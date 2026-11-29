import logging from "./logging";
import utils from "./utils";
import create_uuid from "./uuid";

const log = logging.getLogger("events");

// Event related methods and event factories

// Event listener registration for easy-to-remove event listeners.
//
// The id can be used as a namespace by giving it a prefix, e.g.
// ``<namespace>--<name>``. Listeners with different ids coexist on the same
// event type. All listeners of a namespace on an element can be removed with
// ``remove_event_listener(el, "<namespace>--*")``.
//
// The event_listener_map is a WeakMap and does not keep the elements alive.
// Elements which are removed from the DOM and not referenced otherwise can be
// garbage collected together with their listeners. As a WeakMap cannot be
// iterated, listeners can only be removed per element.
export const event_listener_map = new WeakMap();

/**
 * Delete an entry from the event_listener_map.
 * Also delete the element key if no more entries are registered for it.
 *
 * @param {DOM Node} el - The element.
 * @param {string} id - The id of the entry to delete.
 */
const _delete_entry = (el, id) => {
    const el_events = event_listener_map.get(el);
    if (!el_events) {
        return;
    }
    el_events.delete(id);
    if (!el_events.size) {
        event_listener_map.delete(el);
    }
};

/**
 * Add an event listener to a DOM element under a unique id.
 * If a event is registered under the same id for the same element, the old handler is removed first.
 *
 * @param {DOM Node} el - The element to register the event for.
 * @param {string} event_type - The event type to listen for.
 * @param {string} id - A unique id under which the event is registered.
 * @param {function} cb - The event handler / callback function.
 * @param {Object} opts - Options for the addEventListener API.
 *
 */
const add_event_listener = (el, event_type, id, cb, opts = {}) => {
    if (!el?.addEventListener) {
        return; // nothing to do.
    }
    remove_event_listener(el, id); // do not register one listener twice.

    if (opts?.signal?.aborted) {
        return; // addEventListener would not register the listener either.
    }

    // Create event_listener_map entry if not existent.
    if (!event_listener_map.has(el)) {
        event_listener_map.set(el, new Map());
    }
    let _cb = cb;
    if (opts?.once === true) {
        // For `once` events, also remove the entry from the event_listener_map.
        _cb = (e) => {
            _delete_entry(el, id);
            cb(e);
        };
    }
    // Only `capture` option is necessary for `removeEventListener`.
    event_listener_map
        .get(el)
        .set(id, [event_type, _cb, opts.capture ? opts : undefined]);
    el.addEventListener(event_type, _cb, opts);

    if (opts?.signal) {
        // The signal removes the listener. Also remove the map entry, but
        // only if it was not replaced by a later registration under this id.
        opts.signal.addEventListener(
            "abort",
            () => {
                if (event_listener_map.get(el)?.get(id)?.[1] === _cb) {
                    _delete_entry(el, id);
                }
            },
            { once: true }
        );
    }
};

/**
 * Remove an event listener from a DOM element under a unique id.
 *
 * If an element and id are given, the event listeners for the given element matching the id are removed.
 * If an element but no id is given, all event listeners for that element are removed.
 * Without an element nothing is removed. Listeners cannot be removed from all
 * elements at once, because the event_listener_map is a WeakMap.
 *
 * The id can be a wildcard string, e.g. `test-*-event`, which would match any
 * event which starts with "test-" and ends with "-event". The wildcard "*" can
 * be anywhere in the string and also be used multiple times. If no wildcard is
 * present the search string is used for an exact match.
 *
 * @param {DOM Node} el - The element the event listener was registered on.
 * @param {string} [id] - A unique id under which the event is registered.
 *                        Can be a wildcard string.
 *
 */
const remove_event_listener = (el, id) => {
    if (!el) {
        log.warn(
            "remove_event_listener needs an element. Listeners cannot be removed from all elements at once.",
            id
        );
        return;
    }
    if (!el.removeEventListener) {
        return; // nothing to do.
    }
    const el_events = event_listener_map.get(el);
    if (!el_events) {
        return;
    }
    let entries;
    if (id) {
        // remove event listener with matching id
        const id_regexp = utils.regexp_from_wildcard(id);
        entries = [...el_events.entries()].filter((entry) => id_regexp.test(entry[0]));
    } else {
        // remove all event listeners of element
        entries = [...el_events.entries()];
    }
    for (const entry of entries) {
        // Remove event listener
        el.removeEventListener(entry[1][0], entry[1][1], entry[1][2]);
        // Delete entry and, if empty, the element from event_listener_map.
        _delete_entry(el, entry[0]);
    }
};

/**
 * A scope for event listeners, which can be removed all at once.
 *
 * Listeners are registered via ``add_event_listener`` under the id
 * ``<namespace>--<name>``. The scope remembers the elements and names of its
 * listeners, so that ``remove_all`` can remove all of them on all elements -
 * which is not possible with ``remove_event_listener`` alone, as the
 * event_listener_map cannot be iterated.
 *
 * A scope only removes listeners it registered itself. It keeps its elements
 * referenced until their listeners are removed via the scope. Give a scope
 * the lifetime of its owner, e.g. a pattern instance, and call
 * ``remove_all`` when the owner is destroyed.
 *
 * Usage:
 *     const listeners = events.listener_scope("my-modal");
 *     listeners.add(document, "keydown", "close", on_keydown);
 *     listeners.add(window, "resize", "position", on_resize);
 *     listeners.remove(document, "close");
 *     listeners.remove_all();
 */
class ListenerScope {
    /**
     * @param {string} namespace - The namespace. Must not contain ``*``.
     */
    constructor(namespace) {
        this.namespace = namespace;
        // element -> Set of listener names.
        this._listeners = new Map();
    }

    /**
     * The elements with listeners of this scope.
     *
     * @returns {Set} - A copy of the set of elements.
     */
    get elements() {
        return new Set(this._listeners.keys());
    }

    _id(name) {
        return `${this.namespace}--${name}`;
    }

    /**
     * Add an event listener.
     *
     * Adding a listener under the same name on the same element replaces the
     * previous one.
     *
     * @param {Node|Window} el - The element to register the event listener on.
     * @param {string} event_type - The event type to listen for.
     * @param {string} name - A name for the listener, unique within this scope.
     * @param {function} cb - The event handler / callback function.
     * @param {Object} [opts] - Options for the addEventListener API.
     */
    add(el, event_type, name, cb, opts = {}) {
        if (!el?.addEventListener) {
            return; // nothing to do.
        }
        add_event_listener(el, event_type, this._id(name), cb, opts);
        if (!this._listeners.has(el)) {
            this._listeners.set(el, new Set());
        }
        this._listeners.get(el).add(name);
    }

    /**
     * Remove event listeners of this scope from an element.
     *
     * @param {Node|Window} el - The element the event listeners were registered on.
     * @param {string} [name] - The name of the listener. Can be a wildcard
     *                          string. Without a name, all listeners of this
     *                          scope on the element are removed.
     */
    remove(el, name) {
        const names = this._listeners.get(el);
        if (!names) {
            return;
        }
        const name_regexp = name ? utils.regexp_from_wildcard(name) : null;
        for (const it of [...names]) {
            if (name_regexp && !name_regexp.test(it)) {
                continue;
            }
            remove_event_listener(el, this._id(it));
            names.delete(it);
        }
        if (!names.size) {
            this._listeners.delete(el);
        }
    }

    /**
     * Remove all event listeners of this scope from all elements.
     */
    remove_all() {
        for (const el of [...this._listeners.keys()]) {
            this.remove(el);
        }
    }
}

/**
 * Create a scope for event listeners, which can be removed all at once.
 *
 * @param {string} [namespace] - The namespace. Must not contain ``*``.
 *                               Defaults to a generated unique id.
 *
 * @returns {ListenerScope} - The listener scope.
 */
const listener_scope = (namespace) => {
    return new ListenerScope(namespace || create_uuid());
};

/**
 * Await an event to be thrown.
 *
 * Usage:
 *     await events.await_event(button, "click");
 *
 * @param {DOM Node} el - The element to listen on.
 * @param {String} event_name - The event name to listen for.
 *
 * @returns {Promise} - Returns a Promise which can be used for ``await`` and which will be resolved when the event is throwm.
 *
 */
const await_event = (el, event_name) => {
    // See: https://stackoverflow.com/a/44746691/1337474
    return new Promise((resolve) =>
        el.addEventListener(event_name, resolve, { once: true })
    );
};

/**
 * Await pattern init.
 *
 * Usage:
 *     await events.await_pattern_init(PATTERN);
 *
 * @param {Pattern instance} pattern - The pattern instance, or a Promise of
 *     it as returned when instantiating a lazily loaded pattern.
 *
 * @returns {Promise} - Returns a Promise which can be used for ``await`` and which will be resolved when the event is throwm.
 *
 */
const await_pattern_init = (pattern) => {
    if (typeof pattern?.then === "function") {
        // Lazily loaded patterns (see core/lazy-pattern.js) return a Promise
        // of the pattern instance when instantiated. The instance is created
        // synchronously when the Promise resolves while BasePattern
        // initializes in a later tick, so the listeners below are still
        // registered in time.
        return pattern.then((instance) => {
            if (!instance) {
                throw new Error("The pattern could not be loaded.");
            }
            return await_pattern_init(instance);
        });
    }
    // See: https://stackoverflow.com/a/44746691/1337474
    return new Promise((resolve, reject) => {
        // Case initialized
        pattern.one("init", (e) => {
            if (e.target !== pattern.el) {
                // Don't handle bubbling init events from child elements. We
                // want to check on init events coming directly from this
                // Pattern's element.
                return;
            }
            // Resolve promise and unregister the not-init event handler.
            remove_event_listener(
                pattern.el,
                `basepattern-one--not-init.${pattern.name}.patterns`
            );
            resolve();
        });

        // Case not initialized
        pattern.one("not-init", (e) => {
            if (e.target !== pattern.el) {
                // Don't handle bubbling not-init events from child elements.
                // We want to check on not-init events coming directly from
                // this Pattern's element.
                return;
            }
            // Reject promise and unregister the init event handler.
            remove_event_listener(
                pattern.el,
                `basepattern-one--init.${pattern.name}.patterns`
            );
            reject();
        });
    }).catch(() => {
        throw new Error(`Pattern "${pattern.name}" not initialized.`);
    });
};

/**
 * Event factories
 */

/** Generic event factory.
 *
 * A event factory for a bubbling and cancelable generic event.
 *
 * @param {string} name - The event name.
 * @returns {Event} - Returns a DOM event.
 */
const generic_event = (name) => {
    return new Event(name, {
        bubbles: true,
        cancelable: true,
    });
};


/** Patternslib specifc event factories
 */

class UpdateEvent extends CustomEvent {
    constructor(options) {
        super("pat-update", {
            bubbles: true,
            cancelable: true,
            detail: options
        });
    }
}

const update_event = (options) => {
    return new UpdateEvent(options);
}


/** Web API event factories
 */

const blur_event = () => {
    return new Event("blur", {
        bubbles: false,
        cancelable: false,
    });
};

const click_event = () => {
    return new Event("click", {
        bubbles: true,
        cancelable: true,
    });
};

const change_event = () => {
    return new Event("change", {
        bubbles: true,
        cancelable: false,
    });
};

const focus_event = () => {
    return new Event("focus", {
        bubbles: false,
        cancelable: false,
    });
};

const focusin_event = () => {
    return new Event("focusin", {
        bubbles: true,
        cancelable: false,
    });
};

const focusout_event = () => {
    return new Event("focusout", {
        bubbles: true,
        cancelable: false,
    });
};

const input_event = () => {
    return new Event("input", {
        bubbles: true,
        cancelable: false,
    });
};

const mousedown_event = () => {
    return new Event("mousedown", {
        bubbles: true,
        cancelable: true,
    });
};

const mouseup_event = () => {
    return new Event("mouseup", {
        bubbles: true,
        cancelable: true,
    });
};

const scroll_event = () => {
    return new Event("scroll", {
        bubbles: true,
        cancelable: false,
    });
};

const submit_event = ({ submitter } = { submitter: undefined }) => {
    const event = new Event("submit", {
        bubbles: true,
        cancelable: true,
    });
    event.submitter = submitter; // undefined or the submitting element
    return event;
};

const dragstart_event = () => {
    return new Event("dragstart", {
        bubbles: true,
        cancelable: true,
    });
};

const dragend_event = () => {
    return new Event("dragend", {
        bubbles: true,
        cancelable: true,
    });
};

export default {
    add_event_listener: add_event_listener,
    remove_event_listener: remove_event_listener,
    listener_scope: listener_scope,
    await_event: await_event,
    await_pattern_init: await_pattern_init,
    generic_event: generic_event,
    update_event: update_event,
    blur_event: blur_event,
    click_event: click_event,
    change_event: change_event,
    focus_event: focus_event,
    focusin_event: focusin_event,
    focusout_event: focusout_event,
    input_event: input_event,
    mousedown_event: mousedown_event,
    mouseup_event: mouseup_event,
    scroll_event: scroll_event,
    submit_event: submit_event,
    dragstart_event: dragstart_event,
    dragend_event: dragend_event,
};

export { ListenerScope };
