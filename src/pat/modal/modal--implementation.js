import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import inject from "../inject/inject";
import registry from "../../core/registry";
import utils from "../../core/utils";

// Initialize close-panel functionality.
import "../close-panel/close-panel";

export const parser = new Parser("modal");
parser.addArgument("class");
parser.addArgument("closing", ["close-button"], ["close-button", "outside"], true);
parser.addArgument("close-text", "Close");
parser.addArgument("panel-header-content", ":first:not(.header)");
parser.addArgument("source", null); // If not given, the href should specify the source via a url fragment.
parser.addArgument("target", "#pat-modal");

class Pattern extends BasePattern {
    static name = "modal";
    // div's are turned into modals
    // links, forms and subforms inject modals
    static trigger =
        "div.pat-modal, a.pat-modal, form.pat-modal, .pat-modal.pat-subform";
    static parser = parser;

    is_open = false;
    is_closing = false;

    constructor(el, options, trigger) {
        super(el, options);
        // The injection trigger, passed by the registry when the modal was
        // initialized as part of injected content.
        this.injection_trigger = trigger;
    }

    async init() {
        if (window.__patternslib_import_styles) {
            import("./_modal.scss");
        }

        this.$el = $(this.el);

        const trigger = this.injection_trigger;
        if (trigger && trigger.type === "injection") {
            $.extend(this.options, parser.parse($(trigger.element), {}, false, false));
        }
        if (this.$el.is("div")) {
            this._init_div1();
        } else {
            await this._init_inject1();
        }
    }

    async _init_inject1() {
        // This will get remote content via pat-inject, add the pat-modal class
        // to the result and pat-inject's pattern scanning will then call
        // ``_init_div1``.

        const opts = {
            ...(this.options.source && { source: this.options.source }),
            target: this.options.target,
            class:
                "pat-modal" + (this.options["class"] ? " " + this.options["class"] : ""),
        };
        if (this.options.url) {
            opts.url = this.options.url;
        }
        if (this.options.trigger) {
            opts.trigger = this.options.trigger;
        }

        // if $el is already inside a modal, do not detach #pat-modal,
        // because this would unnecessarily close the modal itself
        if (!this.$el.closest("#pat-modal")) {
            $("#pat-modal").detach();
        }
        this.$el.on(
            `pat-inject-missingSource.${this.jquery_namespace} pat-inject-missingTarget.${this.jquery_namespace}`,
            () => {
                $("#pat-modal").detach();
            }
        );

        await inject.init(this.$el, opts);
    }

    _init_div1() {
        // This is always called and will inject the modal in the page.

        const header = document.createElement("div");
        header.setAttribute("class", "header");

        if (this.options.closing.indexOf("close-button") !== -1) {
            header.innerHTML = `<button type="button" class="close-panel">${this.options.closeText}</button>`;
            registry.scan(header, ["close-panel"]); // initialize close-panel
        }

        // We cannot handle text nodes here
        let $children;
        if (this.options.panelHeaderContent === "none") {
            $children = this.$el.children();
        } else {
            $children = this.$el.children(
                ":last, :not(" + this.options.panelHeaderContent + ")"
            );
        }

        if ($children.length) {
            $children.wrapAll("<div class='panel-content' />");
        } else {
            this.$el.append("<div class='panel-content' />");
        }
        this.$el.children(".panel-content").before(header);
        this.$el.children(this.options.panelHeaderContent).prependTo(header);

        // Restore focus in case the active element was a child of $el and
        // the focus was lost during the wrapping.
        document.activeElement?.focus();

        this._init_handlers();
        this.resize();
        this.setPosition();

        this.is_open = true;
        $("body").addClass("modal-active");
        this.el.dispatchEvent(
            new Event("pat-modal-ready", { bubbles: true, cancelable: true })
        );
    }

    get jquery_namespace() {
        // Instance scoped jQuery event namespace.
        return `pat-modal--${this.uuid}`;
    }

    _init_handlers() {
        this.add_event_listener(this.el, "close-panel", "close-panel", () =>
            this.close()
        );

        this.add_event_listener(document, "keyup", "close-on-escape", (ev) =>
            this._onKeyUp(ev)
        );
        if (this.options.closing.indexOf("outside") !== -1) {
            this.add_event_listener(document, "click", "close-on-outside-click", (ev) =>
                this._onPossibleOutsideClick(ev)
            );
        }

        const debounced_resize = (timeout) =>
            utils.debounce(() => {
                if (!this.destroyed) {
                    this.resize();
                }
            }, timeout);

        this.add_event_listener(window, "resize", "resize", debounced_resize(400));

        // These events are triggered via jQuery and cannot be caught with
        // native event listeners. Use an instance scoped jQuery namespace,
        // which is removed on destroy.
        const ns = this.jquery_namespace;
        $(document).on(
            `pat-inject-content-loaded.${ns}`,
            "#pat-modal",
            debounced_resize(400)
        );
        $(document).on(
            `patterns-injected.${ns}`,
            "#pat-modal,div.pat-modal",
            debounced_resize(400)
        );
        $(document).on(
            `pat-update.${ns}`,
            "#pat-modal,div.pat-modal",
            debounced_resize(50)
        );
    }

    _onPossibleOutsideClick(ev) {
        // Close the modal when clicking outside of it.
        // Use the event path, as the click target might have been removed
        // from the modal in the meantime, e.g. by an injection.
        if (!ev.composedPath().includes(this.el)) {
            this.close();
        }
    }

    _onKeyUp(ev) {
        if (ev.key === "Escape" || ev.which === 27) {
            this.close();
        }
    }

    getTallestChild() {
        let $tallest_child;
        for (const child of $("*", this.$el)) {
            const $child = $(child);
            if (typeof $tallest_child === "undefined") {
                $tallest_child = $child;
            } else if ($child.outerHeight(true) > $tallest_child.outerHeight(true)) {
                $tallest_child = $child;
            }
        }
        return $tallest_child;
    }

    setPosition() {
        this.$el.css("top", ($(window).innerHeight() - this.$el.height()) / 2);
    }

    resize() {
        // reset the height before setting a new one
        this.$el.removeClass("max-height").css("height", "");

        const panel_content_elem = this.$el.find(".panel-content");
        const header_elem = this.$el.find(".header");
        const modal_height =
            panel_content_elem.outerHeight(true) + header_elem.outerHeight(true);
        if (this.$el.height() < modal_height) {
            this.$el.addClass("max-height").css({ height: modal_height + "px" });
            this.setPosition();
        }
    }

    async close() {
        // Close the modal: remove it from the page.
        if (this.is_closing || this.destroyed) {
            return;
        }
        this.is_closing = true;
        await utils.timeout(1); // wait a tick for event handlers (e.g. form submit) have a chance to kick in first.
        this.$el.remove();
        // The pattern is destroyed automatically when removed from the
        // document. Destroy it explicitly for the case it wasn't tracked.
        this.destroy();
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        $(document).off(`.${this.jquery_namespace}`);
        this.$el?.off(`.${this.jquery_namespace}`);
        if (this.is_open) {
            // The modal is closed - either via ``close()`` or because it was
            // removed from the document, e.g. by an injection.
            this.is_open = false;
            $("body").removeClass("modal-active");
            $("body").removeClass("modal-panel");
        }
        super.destroy();
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
