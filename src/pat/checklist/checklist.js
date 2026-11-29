import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import dom from "../../core/dom";
import events from "../../core/events";
import registry from "../../core/registry";
import utils from "../../core/utils";
import "../../core/jquery-ext";

export const parser = new Parser("checklist");
parser.addArgument("select", ".select-all");
parser.addArgument("deselect", ".deselect-all");
parser.addArgument("toggle", ".toggle-all");

class Pattern extends BasePattern {
    static name = "checklist";
    static trigger = ".pat-checklist";
    static parser = parser;

    all_selects = [];
    all_deselects = [];
    all_toggles = [];
    all_checkboxes = [];
    all_radios = [];

    init() {
        this.$el = $(this.el);
        // ``patterns-injected`` is triggered via jQuery.
        this.$el.on("patterns-injected.pat-checklist", this._init.bind(this));

        this.change_handler = utils.debounce(() => {
            if (this.destroyed) {
                return;
            }
            this.change_buttons_and_toggles();
            this.change_checked();
        }, 50);

        this._init();
    }

    _init() {
        this.all_checkboxes = this.el.querySelectorAll(`input[type=checkbox]`);
        this.all_radios = this.el.querySelectorAll("input[type=radio]");

        this.all_selects = dom.find_scoped(this.el, this.options.select);
        for (const btn of this.all_selects) {
            this.add_event_listener(
                btn,
                "click",
                "select-all--click",
                this.select_all.bind(this)
            );
        }

        this.all_deselects = dom.find_scoped(this.el, this.options.deselect);
        for (const btn of this.all_deselects) {
            this.add_event_listener(
                btn,
                "click",
                "deselect-all--click",
                this.deselect_all.bind(this)
            );
        }

        this.all_toggles = dom.find_scoped(this.el, this.options.toggle);
        for (const btn of this.all_toggles) {
            this.add_event_listener(
                btn,
                "click",
                "toggle-all--click",
                this.toggle_all.bind(this)
            );
        }

        // update select/deselect button status
        this.change_buttons_and_toggles();
        this.change_checked();
        this.add_event_listener(
            this.el,
            "change",
            "change-handler--change",
            this.change_handler
        );
    }

    destroy() {
        this.$el?.off("patterns-injected.pat-checklist");
        super.destroy();
    }

    find_siblings(el, sel) {
        // Looks for the closest elements within the `el` tree that match the
        // `sel` selector
        let res;
        let parent = el.parentNode;
        while (parent) {
            res = parent.querySelectorAll(`${sel}:not(${this.options.toggle})`);
            if (res.length || parent === this.el) {
                // return if results were found or we reached the pattern top
                return res;
            }
            parent = parent.parentNode;
        }
    }

    find_checkboxes(ref_el, sel) {
        let chkbxs;
        if (this.options.select.indexOf("#") === 0) {
            chkbxs = this.el.querySelectorAll(sel);
        } else {
            chkbxs = this.find_siblings(ref_el, sel);
        }
        return chkbxs;
    }

    change_buttons_and_toggles() {
        let chkbxs;
        for (const btn of this.all_selects) {
            chkbxs = this.find_checkboxes(btn, "input[type=checkbox]");
            btn.disabled = [...chkbxs]
                .map((el) => el.matches(":checked"))
                .every((it) => it === true);
        }
        for (const btn of this.all_deselects) {
            chkbxs = this.find_checkboxes(btn, "input[type=checkbox]");
            btn.disabled = [...chkbxs]
                .map((el) => el.matches(":checked"))
                .every((it) => it === false);
        }
        for (const tgl of this.all_toggles) {
            chkbxs = this.find_checkboxes(tgl, "input[type=checkbox]");
            tgl.checked = [...chkbxs]
                .map((el) => el.matches(":checked"))
                .every((it) => it === true);
        }
    }

    select_all(e) {
        e.preventDefault();
        const chkbxs = this.find_checkboxes(
            e.target,
            "input[type=checkbox]:not(:checked)"
        );
        for (const box of chkbxs) {
            box.checked = true;
            box.dispatchEvent(events.change_event());
            box.dispatchEvent(events.input_event());
        }
    }

    deselect_all(e) {
        e.preventDefault();
        const chkbxs = this.find_checkboxes(e.target, "input[type=checkbox]:checked");
        for (const box of chkbxs) {
            box.checked = false;
            box.dispatchEvent(events.change_event());
            box.dispatchEvent(events.input_event());
        }
    }

    toggle_all(e) {
        e.preventDefault();
        const checked = e.target.checked;
        const chkbxs = this.find_checkboxes(e.target, "input[type=checkbox]");
        for (const box of chkbxs) {
            box.checked = checked;
            box.dispatchEvent(events.change_event());
            box.dispatchEvent(events.input_event());
        }
    }

    change_checked() {
        for (const it of [...this.all_checkboxes, ...this.all_radios]) {
            for (const label of it.labels) {
                label.classList.remove("checked", "unchecked");
                label.classList.add(it.checked ? "checked" : "unchecked");
            }
        }

        for (const fieldset of dom.querySelectorAllAndMe(this.el, "fieldset")) {
            if (
                fieldset.querySelectorAll(
                    `input[type=checkbox]:checked:not(${this.options.toggle}), input[type=radio]:checked`
                ).length
            ) {
                fieldset.classList.remove("unchecked");
                fieldset.classList.add("checked");
            } else {
                fieldset.classList.remove("checked");
                fieldset.classList.add("unchecked");
            }
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
