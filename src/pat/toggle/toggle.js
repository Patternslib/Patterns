/**
 * Patterns toggle - toggle class on click
 *
 * Copyright 2012-2014 Simplon B.V. - Wichert Akkerman
 */
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import store from "../../core/store";
import utils from "../../core/utils";

const log = logging.getLogger("pat.toggle");

export const parser = new Parser("toggle");
parser.addArgument("selector");
parser.addArgument("event");
parser.addArgument("attr", "class");
parser.addArgument("value");
parser.addArgument("store", "none", ["none", "session", "local"]);

parser.addAlias("attribute", "attr");

export function ClassToggler(values) {
    this.values = values.slice(0);
    if (this.values.length > 1) this.values.push(values[0]);
}

ClassToggler.prototype = {
    toggle(el) {
        const current = this.get(el);
        const next = this.next(current);
        this.set(el, next);
        return next;
    },

    get(el) {
        const classes = el.className.split(/\s+/);
        for (const value of this.values) {
            if (classes.indexOf(value) !== -1) {
                return value;
            }
        }
        return null;
    },

    set(el, value) {
        const values = this.values;
        let classes = el.className.split(/\s+/);
        classes = classes.filter((it) => it && values.indexOf(it) === -1);
        if (value) {
            classes.push(value);
        }
        el.className = classes.join(" ");
        $(el).trigger("pat-update", {
            pattern: "toggle",
            action: "attribute-changed",
            dom: el,
        });
    },

    next(current) {
        if (this.values.length === 1) {
            return current ? null : this.values[0];
        }
        for (let i = 0; i < this.values.length - 1; i++) {
            if (this.values[i] === current) {
                return this.values[i + 1];
            }
        }
        return this.values[0];
    },
};

export function AttributeToggler(attribute) {
    this.attribute = attribute;
}

AttributeToggler.prototype = new ClassToggler([]);
AttributeToggler.prototype.get = function (el) {
    return !!el[this.attribute];
};

AttributeToggler.prototype.set = function (el, value) {
    if (value) el[this.attribute] = value;
    else el.removeAttribute(this.attribute);
};

AttributeToggler.prototype.next = function (value) {
    return !value;
};

class Pattern extends BasePattern {
    static name = "toggle";
    static trigger = ".pat-toggle";
    static parser = parser;

    parser_multiple = true;

    init() {
        this.$el = $(this.el);
        const options = this._validateOptions(this.options);
        this.options = options;

        if (!options.length) {
            return;
        }

        let event_name;
        for (const option of options) {
            if (option.value_storage) {
                const victims = $(option.selector);
                if (!victims.length) {
                    continue;
                }
                const state = option.toggler.get(victims[0]);
                const last_state = option.value_storage.get();
                if (state !== last_state && last_state !== null) {
                    for (const victim of victims) {
                        option.toggler.set(victim, last_state);
                    }
                }
            }
            if (option.event) {
                event_name = option.event;
            } else {
                event_name = "click";
            }
        }

        // Clicking a label of a checkbox would submit two click events - once
        // for the label, the other for the checkbox.
        // Using debounce, we prevent double-toggle which would result in
        // toggling having no effect.
        this.click_debouncer = utils.debounce(() => {
            if (this.destroyed) {
                return;
            }
            this._onClick();
        }, 1);

        // Keep jQuery event handling, so that events triggered via jQuery
        // (e.g. custom events) are still handled.
        this.$el
            .off(".toggle")
            .on(`${event_name || "click"}.toggle`, () => this.click_debouncer())
            .on("keypress.toggle", this._onKeyPress.bind(this));
    }

    destroy() {
        this.$el?.off(".toggle");
        super.destroy();
    }

    _makeToggler(option) {
        if (option.attr === "class") {
            let values = option.value.split(/\s+/);
            values = values.filter((v) => v.length);
            return new ClassToggler(values);
        } else {
            return new AttributeToggler(option.attr);
        }
    }

    _validateOptions(options) {
        const correct = [];

        if (!options.length) {
            return correct;
        }

        for (const [idx, option] of options.entries()) {
            if (!option.selector) {
                log.error("Toggle pattern requires a selector.");
                continue;
            }
            if (option.attr !== "class" && option.value) {
                log.warn("Values are not supported attributes other than class.");
                continue;
            }
            if (option.attr === "class" && !option.value) {
                log.error("Toggle pattern needs values for class attributes.");
                continue;
            }
            if (idx && option.store !== "none") {
                log.warn("store option can only be set on first argument");
                option.store = "none";
            }
            if (option.store !== "none") {
                if (!this.el.id) {
                    log.warn("state persistance requested, but element has no id");
                    option.store = "none";
                } else if (!store.supported) {
                    log.warn(
                        "state persistance requested, but browser does not support webstorage"
                    );
                    option.store = "none";
                } else {
                    const storage = (
                        option.store === "local" ? store.local : store.session
                    )(this.name);
                    option.value_storage = new store.ValueStorage(
                        storage,
                        `${this.el.id}-${idx}`
                    );
                }
            }
            option.toggler = this._makeToggler(option);
            correct.push(option);
        }
        return correct;
    }

    _onClick() {
        for (const option of this.options) {
            const targets = $(option.selector);
            if (!targets.length) {
                continue;
            }
            const toggler = option.toggler;
            const next_state = toggler.toggle(targets[0]);
            for (const target of targets) {
                toggler.set(target, next_state);
            }
            if (option.value_storage) {
                option.value_storage.set(next_state);
            }
        }
    }

    _onKeyPress(event) {
        const keycode = event.keyCode ? event.keyCode : event.which;
        if (keycode === "13") {
            this.$el.trigger("click");
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
