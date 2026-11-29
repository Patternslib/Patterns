import { BasePattern } from "../../core/basepattern";
import registry from "../../core/registry";
import utils from "../../core/utils";

class Pattern extends BasePattern {
    static name = "close-panel";
    static trigger = ".close-panel";

    init() {
        // Close panel support for dialog panels
        // Other modals are handled in pat-modal.
        const dialog_panel = this.el.closest("dialog");
        if (dialog_panel) {
            this.add_event_listener(dialog_panel, "close-panel", "close-dialog", () => {
                dialog_panel.close();
            });
        }

        this.add_event_listener(this.el, "click", "close-panel", async (e) => {
            await utils.timeout(0); // Wait for other patterns, like pat-validation.

            if (
                e.target.matches(":not([formnovalidate])") &&
                e.target.matches("[type=submit], button:not([type=button])") &&
                this.el.closest("form")?.checkValidity() === false
            ) {
                // Prevent closing an invalid form when submitting.
                return;
            }

            this.el.dispatchEvent(
                new Event("close-panel", { bubbles: true, cancelable: true })
            );
        });
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
