import { BasePattern } from "../../core/basepattern";
import registry from "../../core/registry";

class Pattern extends BasePattern {
    static name = "fullscreen-close";
    static trigger = ".close-fullscreen";

    async init() {
        const Screenfull = (await import("screenfull")).default;

        this.add_event_listener(this.el, "click", "exit-fullscreen", () => {
            // no prevent-default nor stop propagation to let
            // the button also do other stuff.
            Screenfull.exit();
        });
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
