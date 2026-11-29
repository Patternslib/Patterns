/**
 * Patterns subform - scoped submission of form content
 *
 * Copyright 2013 Marko Durkovic
 */
import $ from "jquery";
import ajax from "../ajax/ajax";
import { BasePattern } from "../../core/basepattern";
import events from "../../core/events";
import inject from "../inject/inject";
import logging from "../../core/logging";
import registry from "../../core/registry";

const log = logging.getLogger("subform");

class Pattern extends BasePattern {
    static name = "subform";
    static trigger = ".pat-subform";

    init() {
        this.add_event_listener(this.el, "submit", "submit", (e) => this.submit(e));
        for (const input of this.el.querySelectorAll("input")) {
            this.add_event_listener(input, "keydown", "keyboard", (e) =>
                this.keyboard_handler(e)
            );
        }
        for (const button of this.el.querySelectorAll("button[type=submit]")) {
            this.add_event_listener(button, "click", "submit-click", (e) =>
                this.submitClicked(e)
            );
        }
    }

    scopedSubmit($el) {
        const $form = $el.parents("form");
        const $exclude = $form.find(":input").filter(function () {
            return !$(this).is($el.find("*"));
        });
        // make other controls "unsuccessful"
        log.debug("Hiding unwanted elements from submission.");
        const names = $exclude.map(function () {
            const name = $(this).attr("name");
            return name ? name : 0;
        });
        $exclude.each(function () {
            $(this).attr("name", "");
        });
        if ($el.is(".pat-inject") || $el.is(".pat-modal")) {
            inject.submitSubform($el);
        } else {
            // use the native handler, since there could be event handlers
            // redirecting to inject/ajax.
            $form[0].submit();
        }
        // reenable everything
        log.debug("Restoring previous state.");
        $exclude.each(function (i) {
            if (names[i]) {
                $(this).attr("name", names[i]);
            }
        });
    }

    submit(ev) {
        ev.stopPropagation();
        const $this = $(ev.target);
        const $button = $this.find("button[type=submit][formaction]").first();
        if ($button.length) {
            $button.trigger("click");
        } else {
            this.scopedSubmit($this);
        }
    }

    keyboard_handler(ev) {
        // If the user presses the enter key and
        // we have an autosubmit form trigger the subform submission
        if (ev.keyCode != 13) {
            return;
        }
        const $subform = $(ev.target).parents(".pat-subform");
        if (!$subform.is(".pat-autosubmit")) {
            return;
        }
        // Prevent the implicit submission of the surrounding form by the
        // browser. Only the subform is submitted.
        ev.preventDefault();
        $subform[0].dispatchEvent(events.submit_event());
    }

    submitClicked(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        ajax.onClickSubmit(ev); // make sure the submitting button is sent with the form

        // Use the element the listener is registered on and not the
        // eventually clicked child element of the button.
        const $button = $(ev.currentTarget);
        const $sub = $button.parents(".pat-subform").first();
        const formaction = $button.attr("formaction");

        if (formaction) {
            // override the default action and restore afterwards
            if ($sub.is(".pat-inject")) {
                const previousValue = $sub.data("pat-inject");
                $sub.data("pat-inject", inject.extractConfig($sub, { url: formaction }));
                this.scopedSubmit($sub);
                $sub.data("pat-inject", previousValue);
            } else if ($sub.is(".pat-modal")) {
                $sub.data("pat-inject", [
                    $.extend($sub.data("pat-inject")[0], {
                        url: formaction,
                    }),
                ]);
                this.scopedSubmit($sub);
            } else {
                $sub.parents("form").attr("action", formaction);
                this.scopedSubmit($sub);
            }
        } else {
            this.scopedSubmit($sub);
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
