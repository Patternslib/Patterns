import "../../core/jquery-ext";
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import dom from "../../core/dom";
import events from "../../core/events";
import input_change_events from "../../lib/input-change-events";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import utils from "../../core/utils";

const log = logging.getLogger("autosubmit");

export const parser = new Parser("autosubmit");
// - 400ms -> 400
// - 400 -> 400
// - defocus
parser.addArgument("delay", "400ms");

class Pattern extends BasePattern {
    static name = "autosubmit";
    static trigger = ".pat-autosubmit, .pat-auto-submit";
    static parser = parser;

    // Timer of the debounced input-change handler.
    debounce_timer = { timer: null };

    init() {
        this.$el = $(this.el);
        if (this.options.delay !== "defocus") {
            this.options.delay = parseInt(this.options.delay.replace(/[^\d]*/g, ""), 10);
        }

        input_change_events.setup(this.$el, "autosubmit");
        this.registerListeners();
        this.registerTriggers();
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        clearTimeout(this.debounce_timer.timer);
        if (this.$el) {
            // Only clean up, if the pattern was initialized.
            input_change_events.remove(this.$el, "autosubmit");
            this.$el.off(".pat-autosubmit");
        }
        super.destroy();
    }

    registerListeners() {
        this.add_event_listener(
            this.el,
            "input-change-delayed",
            "input-change-delayed",
            (e) => this.onInputChange(e)
        );
        this.registerSubformListeners();
        this.$el.on("patterns-injected.pat-autosubmit", (e, cfg, el, injected) =>
            this.refreshListeners(e, cfg, el, injected)
        );
        this.$el.on("pat-update.pat-autosubmit", (e, data) => {
            // Refresh on some pat-update events.
            if (
                (data?.pattern === "clone" && data?.action === "removed") ||
                data?.pattern === "sortable"
            ) {
                // Directly submit when removing a clone or changing the sorting.
                dom.find_form(this.el).dispatchEvent(events.submit_event());
                log.debug(
                    `triggered by pat-update, pattern: ${data.pattern}, action: ${data.action}`
                );
            } else if (data?.pattern === "clone") {
                // Refresh listeners on cloning.
                this.refreshListeners(e, null, null, data.dom);
            }
        });
    }

    registerSubformListeners() {
        /* If there are subforms, we need to listen on them as well, so
         * that only the subform gets submitted if an element inside it
         * changes.
         */

        // get all subforms whice are not yet auto submit forms.
        const subforms = this.el.querySelectorAll(
            ".pat-subform:not(.pat-autosubmit):not(.pat-auto-submit)"
        );
        for (const subform of subforms) {
            // register autosubmit on subform
            this.add_event_listener(
                subform,
                "input-change-delayed",
                "input-change-delayed--subform",
                (e) => this.onInputChange(e)
            );
        }
    }

    refreshListeners(ev, cfg, el, injected) {
        this.registerSubformListeners();
        // Register change event handlers for new inputs injected into this form
        input_change_events.setup($(injected), "autosubmit");
    }

    registerTriggers() {
        const isText = this.$el.is("input:text, input[type=search], textarea");
        if (this.options.delay === "defocus" && !isText) {
            log.error(
                "The defocus delay value makes only sense on text input elements."
            );
            return;
        }

        const trigger_event = (ev) => {
            if (ev.target.closest(this.trigger) !== this.el) {
                // Let a nested auto-submit element handle the event.
                return;
            }
            ev.target.dispatchEvent(events.generic_event("input-change-delayed"));
        };
        if (this.options.delay === "defocus") {
            this.$el.on("input-defocus.pat-autosubmit", trigger_event);
        } else if (this.options.delay > 0) {
            this.$el.on(
                "input-change.pat-autosubmit",
                utils.debounce(trigger_event, this.options.delay, this.debounce_timer)
            );
        } else {
            this.$el.on("input-change.pat-autosubmit", trigger_event);
        }
    }

    onInputChange(e) {
        // Stop the event here, so that it is not handled by a parent
        // auto-submit element or by a second listener on the same subform.
        e.stopImmediatePropagation();
        dom.find_form(e.target).dispatchEvent(
            events.submit_event({ submitter: e.target })
        );
        log.debug(
            `submit event triggered by event ${e.type} by submitter (1) on (2)`,
            e.target,
            this.el
        );
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
