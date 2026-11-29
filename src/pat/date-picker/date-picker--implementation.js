/* pat-date-picker  - Polyfill for input type=date */
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import dom from "../../core/dom";
import events from "../../core/events";
import registry from "../../core/registry";
import store from "../../core/store";
import utils from "../../core/utils";

const log = logging.getLogger("date-picker");

export const parser = new Parser("date-picker");
parser.addArgument("behavior", "styled", ["native", "styled", "editable"]);
parser.addArgument("week-numbers", [], ["show", "hide"]);
parser.addArgument("i18n"); // URL pointing to JSON resource with i18n values
parser.addArgument("first-day", 0);
parser.addArgument("after");
parser.addArgument("offset-days", 0);

parser.add_argument("output-format", null);
parser.add_argument("locale", null);

parser.addAlias("behaviour", "behavior");

/* JSON format for i18n
 * { "previousMonth": "Previous Month",
 *   "nextMonth"    : "Next Month",
 *   "months"       : ["January","February","March","April","May","June","July","August","September","October","November","December"],
 *   "weekdays"     : ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"],
 *   "weekdaysShort": ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
 * } */

export const storage = store.session("pat-date-picker");

class Pattern extends BasePattern {
    static name = "date-picker";
    static trigger = ".pat-date-picker";
    static parser = parser;

    format = "YYYY-MM-DD";
    pikaday = null;

    async init() {
        const el = this.el;
        const disabled = this.el.disabled;

        if (!disabled && this.options.after) {
            // Set the date depending on another date which must be ``offset-days``
            // BEFORE this date. Only set it, if the other date is AFTER this
            // date.
            const befores = document.querySelectorAll(this.options.after);
            for (const b_el of befores) {
                this.add_event_listener(b_el, "change", "update-after", (e) => {
                    let b_date = e.target.value; // the "before-date"
                    b_date = b_date ? new Date(b_date) : null;
                    if (!b_date) {
                        return;
                    }
                    let a_date = this.el.value; // the "after-date"
                    a_date = a_date ? new Date(a_date) : null;
                    if (!a_date || a_date < b_date) {
                        const offset = this.options.offsetDays || 0;
                        b_date.setDate(b_date.getDate() + offset);
                        this.el.value = b_date.toISOString().substring(0, 10);
                        this.dispatch_change_event();
                    }
                });
            }
        }

        let display_el;
        if (this.options.behavior === "styled") {
            dom.hide(el); // hide input, but keep active (e.g. for validation)

            display_el = document.createElement("time");
            display_el.setAttribute("class", "output-field");
            display_el.setAttribute("datetime", el.value);
            if (disabled) {
                display_el.classList.add("disabled");
            }
            el.insertAdjacentElement("beforebegin", display_el);

            // Suppress label activation of the hidden date input while keeping
            // clicks on other controls, such as a companion time field.
            const label = display_el.closest("label");
            if (label) {
                this.add_event_listener(label, "click", "suppress-label-click", (e) => {
                    if (!e.target.closest("input, button, select, textarea, a[href]")) {
                        e.preventDefault();
                    }
                });
            }

            let pat_display_time;
            if (this.options.outputFormat) {
                const PatDisplayTime = (await import("../display-time/display-time--implementation")).default; // prettier-ignore
                const display_time_config = { format: this.format };
                if (this.options.outputFormat) {
                    display_time_config["output-format"] = this.options.outputFormat;
                }
                if (this.options.locale) {
                    display_time_config.locale = this.options.locale;
                }
                pat_display_time = new PatDisplayTime(display_el, display_time_config);
                // Wait for pat-display-time to format the date before adding
                // the clear button and placeholder.
                try {
                    await events.await_pattern_init(pat_display_time);
                } catch {
                    // Not initialized, e.g. because the element was removed.
                }
                if (this.destroyed) {
                    return;
                }
            } else if (this.el.value) {
                display_el.textContent = el.value;
            }

            // Add the additional elements "clear button" and placeholder to
            // the `<time>` element.
            const _add_additional = () => {
                this.add_clear_button(display_el);
                if (!this.el.value && this.el.placeholder) {
                    display_el.innerHTML = `<span class="placeholder">${this.el.placeholder}</span>`;
                }
            };
            _add_additional();

            this.add_event_listener(this.el, "change", "update-display", () => {
                display_el.setAttribute("datetime", this.el.value);
                if (pat_display_time && this.el.value) {
                    pat_display_time.format();
                } else {
                    //} else if (this.el.value) {
                    display_el.textContent = this.el.value;
                }
                _add_additional();
            });

            if (disabled) {
                // nothing else to do here...
                return;
            }
        } else if (disabled) {
            return;
        } else if (
            this.options.behavior !== "editable" &&
            utils.checkInputSupport("date", "invalid date")
        ) {
            // behavior native with native support.
            return;
        } else if (el.getAttribute("type") === "date") {
            // behavior native but no native support.
            // Fallback JS date picker with a text input field.
            el.setAttribute("type", "text");
        }

        if (window.__patternslib_import_styles) {
            import("./_date-picker.scss");
        }
        const Pikaday = (await import("pikaday")).default;

        const config = {
            field: el,
            trigger: display_el || el,
            format: this.format,
            firstDay: this.options.firstDay,
            showWeekNumber: this.options.weekNumbers === "show",
            onSelect: () => this.dispatch_change_event(),
            onClose: () => {
                if (this.options.behavior === "styled" && !this.el.value) {
                    // focus-out the input field so that pat-validate can kick
                    // in when nothing was selected.
                    el.dispatchEvent(events.focusout_event());
                }
            },
        };

        if (el.getAttribute("min")) {
            config.minDate = new Date(`${el.getAttribute("min")}T00:00:00`);
        }
        if (el.getAttribute("max")) {
            config.maxDate = new Date(`${el.getAttribute("max")}T00:00:00`);
        }

        if (this.options.i18n) {
            let i18n = storage.get(this.options.i18n);
            if (!i18n) {
                try {
                    const response = await fetch(this.options.i18n);
                    i18n = await response.json();
                    storage.set(this.options.i18n, i18n);
                } catch {
                    log.error(
                        `date-picker could not load i18n for ${this.options.i18n}`,
                    );
                }
            }
            if (i18n) {
                config.i18n = i18n;
            }
        }
        if (this.destroyed) {
            // Destroyed while loading the dependencies.
            return;
        }
        this.pikaday = new Pikaday(config);
    }

    destroy() {
        this.pikaday?.destroy();
        this.pikaday = null;
        super.destroy();
    }

    add_clear_button(el_append_to) {
        if (!this.el.disabled && !this.el.required && this.el.value) {
            // Add clear button
            const clear_button = document.createElement("span");
            clear_button.setAttribute("class", "cancel-button");
            clear_button.addEventListener("click", (e) => {
                e.stopPropagation();
                this.el.value = null;
                this.dispatch_change_event();
            });
            el_append_to.appendChild(clear_button);
        }
    }

    dispatch_change_event() {
        const event = new Event("change", {
            bubbles: true,
            cancelable: true,
        });
        // Set ``firedBy` to prevent pikaday to call it's own handler and land
        // in an infinite loop.
        event.firedBy = this.pikaday;
        this.el.dispatchEvent(event);

        // Also trigger input-change
        $(this.el).trigger("input-change");
        $(this.el.form).trigger("input-change");
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
