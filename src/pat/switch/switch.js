// Patterns switch - toggle classes on click
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import logging from "../../core/logging";
import registry from "../../core/registry";
import store from "../../core/store";
import utils from "../../core/utils";

const log = logging.getLogger("pat.switch");

export const parser = new Parser("switch");
parser.addArgument("selector");
parser.addArgument("remove");
parser.addArgument("add");
parser.addArgument("store", "none", ["none", "session", "local"]);

class Pattern extends BasePattern {
    static name = "switch";
    static trigger = ".pat-switch";
    static parser = parser;

    parser_multiple = true;

    init() {
        this.options = this._validateOptions(this.options);

        this.add_event_listener(this.el, "click", "on-click", (e) => {
            if (this.el.tagName === "A") {
                e.preventDefault();
            }
            this._go();
        });

        for (const option of this.options) {
            if (option.store !== "none") {
                option._storage = (
                    option.store === "local" ? store.local : store.session
                )("switch");
                const state = option._storage.get(option.selector);
                if (state && state.remove === option.remove && state.add === option.add)
                    this._update(option.selector, state.remove, state.add);
            }
        }
    }

    execute() {
        // API to toggle a switch
        this._go();
    }

    _go() {
        for (const option of this.options) {
            this._update(option.selector, option.remove, option.add);
            if (option._storage)
                option._storage.set(option.selector, {
                    remove: option.remove,
                    add: option.add,
                });
        }
        $(this.el).trigger("resize"); // See: https://github.com/Patternslib/Patterns/pull/539
    }

    _validateOptions(options) {
        var correct = [];

        let logged_error = false;
        for (var i = 0; i < options.length; i++) {
            var option = options[i];
            if (option.selector && (option.remove || option.add)) {
                correct.push(option);
            } else {
                log.error(
                    "Switch pattern requires selector and one of add or remove.",
                    this.el
                );
                logged_error = true;
            }
        }

        if (!correct.length && !logged_error) {
            log.error("Switch without options cannot be initialized.", this.el);
        }

        return correct;
    }

    _update(selector, remove, add) {
        const targets = document.querySelectorAll(selector);
        for (const target of targets) {
            if (remove) {
                utils.removeWildcardClass(target, remove);
            }

            if (add) {
                target.classList.add(add);
            }

            $(target).trigger("pat-update", {
                pattern: "switch",
                action: "attribute-changed",
                dom: target,
            });
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
