/* Patterns selectbox - Expose select option for (un)checking. */
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import dom from "../../core/dom";
import registry from "../../core/registry";

class Pattern extends BasePattern {
    static name = "selectbox";
    static trigger = ".pat-select";

    all_selects = [];
    reset_timer = null;

    init() {
        const el = this.el;

        if (el.form) {
            this.add_event_listener(el.form, "reset", "update-on-reset", () =>
                this.form_reset(),
            );
        }

        this.all_selects = dom.querySelectorAllAndMe(el, "select:not([multiple])");
        for (const sel of this.all_selects) {
            // create parent span if not direct child of a label
            if (!sel.parentNode.matches("label")) {
                dom.wrap(sel, document.createElement("span"));
            }
            this.change_select(sel);
            // Use jQuery to also catch change events triggered by jQuery.
            $(sel).on(`change.${this.event_namespace}`, () => this.change_select(sel));
        }
    }

    get event_namespace() {
        // Instance specific jQuery event namespace.
        return `pat-selectbox-${this.uuid}`;
    }

    destroy() {
        window.clearTimeout(this.reset_timer);
        $(this.all_selects).off(`.${this.event_namespace}`);
        super.destroy();
    }

    form_reset() {
        // This event is triggered before the form is reset, and we need
        // the post-reset state to update our pattern. Use a small delay
        // to fix this.
        window.clearTimeout(this.reset_timer);
        this.reset_timer = window.setTimeout(() => {
            for (const sel of this.all_selects) {
                this.change_select(sel);
            }
        }, 50);
    }

    change_select(el) {
        el.parentNode.setAttribute("data-option", el.querySelector("option:checked")?.text || ''); // prettier-ignore
        el.parentNode.setAttribute("data-option-value", el.value);
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
