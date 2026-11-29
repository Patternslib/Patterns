import { BasePattern } from "../../core/basepattern";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import registry from "../../core/registry";

const log = logging.getLogger("minimalpattern");

export const parser = new Parser("minimalpattern");
parser.addArgument("background-color", "green");

class Pattern extends BasePattern {
    static name = "minimalpattern";
    static trigger = ".pat-minimalpattern";
    static parser = parser;

    init() {
        // The options are parsed from the element automatically and are
        // available as ``this.options``.
        //
        // Event listeners registered with ``add_event_listener`` are removed
        // when the pattern is destroyed.
        this.add_event_listener(this.el, "click", "change-color", (e) =>
            this.change_color(e)
        );
        log.info("pattern initialized");
    }

    change_color(e) {
        e.preventDefault();
        this.el.style["background-color"] = this.options.backgroundColor;
        log.info("element clicked");
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
