// Patterns notification - Display (self-healing) notifications.
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import dom from "../../core/dom";
import events from "../../core/events";
import inject from "../inject/inject";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import utils from "../../core/utils";

// Initialize close-panel functionality.
import "../close-panel/close-panel";

const log = logging.getLogger("notification");
//log.setLevel(logging.Level.DEBUG);

export const parser = new Parser("notification");
parser.addArgument("type", "static", ["static", "banner"]);
parser.addArgument("healing", "5s");
parser.addArgument("controls", "icons", ["icons", "buttons", "none"]);
parser.addArgument("class");
parser.addArgument("close-text", "Close");

// Counter for unique notification panel ids.
let count = 0;

class Pattern extends BasePattern {
    static name = "notification";
    static trigger = ".pat-notification";
    static parser = parser;

    // The notification panel wrapping the pattern element.
    panel = null;

    init() {
        if (this.el.matches("a, form")) {
            this._init_inject();
        } else {
            this.panel = this._init_notification(this.el, this.options);
        }
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        // Stop the healing timer of the notification panel of this element.
        // Notifications created via injection are independent of the
        // triggering element and heal on their own.
        if (this.panel) {
            clearTimeout(dom.get_data(this.panel, "timer"));
        }
        super.destroy();
    }

    _init_notification(el, options) {
        count++;

        const closetext = options.closeText;

        const wrapper = document.createElement("div");
        wrapper.setAttribute("id", `pat-notification-${count}`);
        wrapper.setAttribute("class", "pat-notification-panel");
        dom.wrap(el, wrapper);

        events.add_event_listener(
            wrapper,
            "mouseenter",
            "notification__mouseenter",
            this.onMouseEnter.bind(this)
        );
        events.add_event_listener(
            wrapper,
            "mouseleave",
            "notification__mouseleave",
            this.onMouseLeave.bind(this)
        );

        if (options["class"]) {
            wrapper.classList.add(options["class"]);
        }

        if (!Array.isArray(options.controls)) {
            options.controls = [options.controls];
        }

        // add close icon if requested
        if (options.controls.indexOf("icons") >= 0) {
            wrapper.append(
                dom.create_from_string(
                    `<button type="button" class="close-panel">${closetext}</button>`
                )
            );
        }

        // add close button if requested
        if (options.controls.indexOf("buttons") >= 0) {
            wrapper.append(
                dom.create_from_string(
                    `<div class="button-bar">
                    <button type="button" class="close-panel">${closetext}</button>
                </div>`
                )
            );
        }

        if (wrapper.querySelector(".close-panel")) {
            events.add_event_listener(
                wrapper,
                "close-panel",
                "pat-notification--close-panel",
                this.onClick.bind(this)
            );
            registry.scan(wrapper, ["close-panel"]);
        } else {
            events.add_event_listener(
                wrapper,
                "click",
                "notification__click",
                this.onClick.bind(this)
            );
        }

        if (options.type === "banner") {
            let container = document.querySelector("#pat-notification-banners");
            if (!container) {
                container = document.createElement("div");
                container.setAttribute("id", "pat-notification-banners");
                container.setAttribute("class", "pat-notification-container");
                document.body.append(container);
            }
            container.append(wrapper);
        }

        let healing = options.healing;
        if (healing !== "persistent") {
            healing = utils.parseTime(healing);
        }

        log.debug(`Healing value is: ${healing}`);
        dom.set_data(wrapper, "healing", healing);

        $(el).animate({ opacity: 1 }, "fast", () => {
            this.init_remove_timer(wrapper);
        });

        return wrapper;
    }

    _init_inject() {
        this.add_event_listener(this.el, "pat-inject-success", "inject-success", (e) => {
            const $trigger = $(e.target);
            const cfg = parser.parse($trigger, { type: "banner" });

            const $temp = $("#pat-notification-temp")
                .contents()
                .wrapAll("<div/>")
                .parent()
                .addClass("pat-notification");

            if ($trigger.is("a")) {
                $trigger.after($temp);
            } else {
                $temp.prependTo($trigger);
            }
            this._init_notification($temp[0], cfg);

            // XXX: Do this later as inject tries to access its target afterwards.
            // This should be fixed in injection.
            setTimeout(() => {
                $("#pat-notification-temp").remove();
            }, 0);
        });
        inject.init($(this.el), {
            target: "#pat-notification-temp",
        });
    }

    init_remove_timer(panel) {
        const healing = dom.get_data(panel, "healing");
        if (healing !== "persistent") {
            clearTimeout(dom.get_data(panel, "timer"));
            dom.set_data(
                panel,
                "timer",
                setTimeout(() => {
                    log.debug("Timeout reached.");
                    this.remove(panel);
                }, healing)
            );
        }
    }

    onMouseEnter(e) {
        dom.set_data(e.target, "persistent", true);
    }

    onMouseLeave(e) {
        const panel = e.target;
        dom.set_data(panel, "persistent", false);
        this.init_remove_timer(panel);
    }

    onClick(e) {
        const panel = e.target.closest(".pat-notification-panel");
        dom.set_data(panel, "persistent", false);
        this.remove(panel);
    }

    remove(panel) {
        if (
            dom.get_data(panel, "persistent") === true ||
            dom.get_data(panel, "removing") === true
        ) {
            return;
        }
        const $panel = $(panel);

        dom.set_data(panel, "removing", true);

        $panel.stop(true).animate(
            { opacity: 0 },
            {
                step() {
                    if (dom.get_data(panel, "persistent") === true) {
                        // remove the timer and show notification
                        clearTimeout(dom.get_data(panel, "timer"));
                        $panel.stop(true).animate({ opacity: 1 });
                        dom.set_data(panel, "removing", false);
                        return false;
                    }
                },

                complete() {
                    $panel.off(".pat-notification");
                    $panel.slideUp("slow", () => {
                        $panel.remove();
                    });
                },
            }
        );
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
