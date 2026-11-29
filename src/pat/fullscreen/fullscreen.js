import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import logging from "../../core/logging";
import registry from "../../core/registry";

// Lazy loading modules.
let Screenfull;

const log = logging.getLogger("fullscreen");

export const parser = new Parser("fullscreen");
parser.addArgument("selector", null); // Selector for the fullscreen element.
parser.addArgument("close-button", "none", ["none", "show"]); // Inject a fullscreen button.

class Pattern extends BasePattern {
    static name = "fullscreen";
    static trigger = ".pat-fullscreen";
    static parser = parser;

    // Screenfull change handler which removes the exit button.
    exit_button_change_handler = null;

    async init() {
        Screenfull = (await import("screenfull")).default;
        this.add_event_listener(this.el, "click", "fullscreen", (event) =>
            this.fullscreen_handler(event),
        );
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        if (this.exit_button_change_handler) {
            Screenfull.off("change", this.exit_button_change_handler);
            this.exit_button_change_handler = null;
        }
        super.destroy();
    }

    fullscreen_handler(event) {
        event.preventDefault();
        // querying the fullscreen element fs_el and inside the event
        // handler instead of outside allows for dynamic injecting
        // fullscreen elements even after pattern initialization.
        let fs_el_sel = this.options.selector
            ? this.options.selector
            : this.el.getAttribute("href");
        fs_el_sel = fs_el_sel ? fs_el_sel : "body";
        const fs_el = document.querySelector(fs_el_sel);
        if (fs_el) {
            // setting page to fullscreen
            Screenfull.request(fs_el);
            if (this.options.closeButton === "show") {
                this.setup_exit_button(fs_el);
            }
        } else {
            log.error("No fullscreen element found.");
        }
    }

    setup_exit_button(fs_el) {
        // Remove a previous exit button and its change handler.
        this.remove_exit_button();

        // setting up the exit button
        const exit_el = document.createElement("button");
        exit_el.className = "pat-fullscreen-close-fullscreen";
        exit_el.title = "Exit fullscreen";
        exit_el.appendChild(document.createTextNode("Exit fullscreen"));
        exit_el.addEventListener("click", (e) => {
            e.preventDefault();
            Screenfull.exit();
        });
        fs_el.appendChild(exit_el);
        this.exit_el = exit_el;

        this.exit_button_change_handler = () => {
            // Removing exit button.
            // The button is also removed when pressing the <ESC> button.
            if (!Screenfull.isFullscreen) {
                this.remove_exit_button();
            }
        };
        Screenfull.on("change", this.exit_button_change_handler);
    }

    remove_exit_button() {
        if (this.exit_button_change_handler) {
            Screenfull.off("change", this.exit_button_change_handler);
            this.exit_button_change_handler = null;
        }
        this.exit_el?.remove();
        this.exit_el = null;
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
