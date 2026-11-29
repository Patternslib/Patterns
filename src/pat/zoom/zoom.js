import { BasePattern } from "../../core/basepattern";
import registry from "../../core/registry";
import Parser from "../../core/parser";

export const parser = new Parser("zoom");
parser.addArgument("min", 0);
parser.addArgument("max", 2);

class Pattern extends BasePattern {
    static name = "zoom";
    static trigger = ".pat-zoom";
    static parser = parser;

    slider = null;

    init() {
        this.slider = document.createElement("input");
        this.slider.type = "range";
        this.slider.step = "any";
        this.slider.min = this.options.min;
        this.slider.max = this.options.max;
        this.slider.value = 1;
        this.el.before(this.slider);

        for (const event_type of ["change", "input"]) {
            this.add_event_listener(
                this.slider,
                event_type,
                `zoom-on-${event_type}`,
                () => this.zoom(),
            );
        }
    }

    zoom() {
        this.el.style.zoom = this.slider.value;
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
