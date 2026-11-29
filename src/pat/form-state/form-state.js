import $ from "jquery";
import "../../core/jquery-ext"; // for findInclusive used in input-change-events
import { BasePattern } from "../../core/basepattern";
import logging from "../../core/logging";
import registry from "../../core/registry";
import Modal from "../modal/modal"; // Lazily loaded.
import input_change_events from "../../lib/input-change-events";

const log = logging.getLogger("form-state");

class Pattern extends BasePattern {
    static name = "form-state";
    static trigger = "form.pat-form-state";

    init() {
        this.$el = $(this.el);

        input_change_events.setup(this.$el, this.name);

        // XXX: hide reset buttons until we have proper handling for them
        this.$el.find("[type=reset]").hide();

        this.setReset();

        // remember initial state of the form and after
        // successfull submission
        this.$el.data("pat-ajax.state", this.$el.serializeArray());
        this.$el.on("pat-ajax-success.pat-form-state-save", () => this.saveState());
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        input_change_events.remove(this.$el, this.name);
        this.$el.off(".pat-form-state");
        this.$el.off(".pat-form-state-save");
        super.destroy();
    }

    saveState() {
        const $form = this.$el;
        $form.data("pat-ajax.previous-state", $form.data("pat-ajax.state"));
        $form.data("pat-ajax.state", $form.serializeArray());
        $form.trigger("pat-form-state-saved");
    }

    setModified() {
        const $form = this.$el;

        $form.find("[type=reset]").prop("disabled", false);
        $form.find("[type=submit]").prop("disabled", false);

        $form
            .addClass("modified")
            .off(".pat-form-state")
            .one("reset.pat-form-state", () => this.setReset())
            .one("pat-ajax-error.pat-form-state", (event) => this.setError(event))
            .one("pat-ajax-success.pat-form-state", (event) => this.setSaved(event));
        log.debug("modified");
    }

    setReset() {
        const $form = this.$el;

        // hide only if form has changeable inputs
        if (
            $form
                .find(
                    ':input[type!="hidden"][type!="submit"]' +
                        '[type!="reset"][type!=button]'
                )
                .not("button").length
        ) {
            $form.find("[type=reset]").prop("disabled", true);
            $form.find("[type=submit]").prop("disabled", true);
        }

        $form
            .removeClass("modified")
            .off(".pat-form-state")
            .one("input-change.pat-form-state", () => this.setModified());
        log.debug("reset");
    }

    setError(event) {
        const msg = [event.jqxhr.status, event.jqxhr.statusText].join(" ");
        const modal_el = $(
            "<div class='pat-modal small'>" +
                "<h3>Error</h3>" +
                "<div class='wizard-box'>" +
                "<div class='panel-body'>" +
                "<p>A server error has occured.</p>" +
                "<p>The error message is: <strong>" +
                msg +
                "</strong>.</p>" +
                "</div>" +
                "<div class='buttons panel-footer'>" +
                "<button class='close-panel'>Ok</button>" +
                "</div>" +
                "</div>" +
                "</div>"
        ).appendTo($("body"))[0];
        new Modal(modal_el);
    }

    setSaved(event) {
        if (event.target !== this.el) {
            return;
        }

        const $form = this.$el;
        this.setReset();

        const time = new Date();
        const timestr =
            time.getHours() + ":" + time.getMinutes() + ":" + time.getSeconds();
        $form.find("time.last-saved").remove();
        $form.prepend(
            "<time class='last-saved' datetime='" + timestr + "'>" + timestr + "</time>"
        );

        $form.addClass("saved");
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
