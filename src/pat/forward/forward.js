// Patterns forward - Forward click events
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import utils from "../../core/utils";

export const parser = new Parser("forward");
parser.addArgument("selector");
parser.addArgument("trigger", "click", ["click", "auto"]);
parser.addArgument("delay");

class Pattern extends BasePattern {
    static name = "forward";
    static trigger = ".pat-forward";
    static parser = parser;

    skip = false;

    init() {
        if (!this.options.selector) {
            return;
        }
        if (this.options.delay) {
            this.options.delay = utils.parseTime(this.options.delay);
        }

        this.add_event_listener(this.el, "click", "on-click", this.on_click.bind(this));
        if (this.options.trigger === "auto") {
            this.el.click();
        }
    }

    async on_click(event) {
        if (this.skip) {
            this.skip = false;
            return;
        }
        event.preventDefault();
        if (this.options.delay) {
            await utils.timeout(this.options.delay);
            if (this.destroyed) {
                return;
            }
        }
        let targets;
        if (this.options.selector === "self") {
            this.skip = true;
            targets = [this.el];
        } else {
            targets = document.querySelectorAll(this.options.selector);
        }
        for (const el of targets) {
            el.click();
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };

// Notes:
//
// We're using `ELEMENT.click()` instead of
// `ELEMENT.dispatchEvent(new Event("click"))`.
// The latter doesn't get recognized by jQuery and does not invoke the default
// action on an <a href> element.
//
