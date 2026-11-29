/**
 * Patterns carousel
 *
 * Copyright 2017 Syslab.com GmbH Alexander Pilz
 */
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import dom from "../../core/dom";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import utils from "../../core/utils";

export const parser = new Parser("carousel");
parser.addArgument("auto-play", false);
parser.addArgument("auto-play-speed", 1000);
parser.addArgument("speed", 500);
parser.addArgument("height", "fixed");
parser.addArgument("arrows", "show");
parser.addArgument("slides-to-show", 1);
parser.addArgument("slides-to-scroll", 1);
parser.addArgument("dots", "show");
parser.addArgument("append-dots", "");
parser.addArgument("infinite", false);

class Pattern extends BasePattern {
    static name = "carousel";
    static trigger = ".pat-carousel";
    static parser = parser;

    abort_controller = null;
    panel_links = [];

    async init() {
        if (window.__patternslib_import_styles) {
            import("slick-carousel/slick/slick.scss");
        }
        await import("slick-carousel");
        if (this.destroyed) {
            return;
        }

        this.settings = {
            autoplay: this.options.auto.play,
            autoplaySpeed: this.options.auto["play-speed"],
            speed: this.options.speed,
            adaptiveHeight: this.options.height === "adaptive",
            arrows: this.options.arrows === "show",
            slidesToShow: this.options.slides["to-show"],
            slidesToScroll: this.options.slides["to-scroll"],
            dots: this.options.dots === "show",
            infinite: this.options.infinite,
        };
        if (this.options.appendDots) {
            this.settings.appendDots = this.options.appendDots;
        }

        this.setup();

        // Recalculate the carousel dimensions whenever an image or video
        // within has been loaded. This also catches elements which are added
        // later.
        const update = utils.debounce(() => {
            if (!this.destroyed && this.el.classList.contains("slick-initialized")) {
                $(this.el).slick("setPosition");
            }
        }, 100);
        this.abort_controller = new AbortController();
        dom.on_media_loaded(this.el, update, { signal: this.abort_controller.signal });
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.abort_controller?.abort();
        if (this.el.classList.contains("slick-initialized")) {
            // Remove slick's window event listeners and timers.
            $(this.el).slick("unslick");
        }
        $(this.el).off(`.${this.event_namespace}`);
        super.destroy();
    }

    setup() {
        // Lazy loading: Slick loads images with a ``data-lazy`` attribute
        // when their slide is about to be shown.
        for (const img of this.el.querySelectorAll("img[data-src]")) {
            if (!img.hasAttribute("data-lazy")) {
                img.setAttribute("data-lazy", img.getAttribute("data-src"));
                img.removeAttribute("data-src");
            }
        }

        // Get the panel ids before initializing slick, which might replace
        // them with its own ids.
        const panel_ids = [...this.el.children].map((panel) => panel.id);

        const $carousel = $(this.el);
        $carousel.slick(this.settings);

        // Links pointing to a panel make the carousel jump to that panel.
        this.panel_links = [];
        panel_ids.forEach((id, index) => {
            if (!id) {
                return;
            }
            const links = document.querySelectorAll(`a[href="#${CSS.escape(id)}"]`);
            for (const link of links) {
                this.add_event_listener(link, "click", "panel-link", (event) => {
                    event.preventDefault();
                    $carousel.slick("slickGoTo", index);
                });
                this.panel_links.push({ link: link, index: index });
            }
        });
        this.update_panel_links($carousel.slick("slickCurrentSlide"));

        // Slick triggers its events via jQuery.
        $carousel.on(
            `afterChange.${this.event_namespace}`,
            (event, slick, current_index) => {
                if (slick.$slider[0] !== this.el) {
                    // Event from a nested carousel.
                    return;
                }
                this.update_panel_links(current_index);
            },
        );
    }

    get event_namespace() {
        return `pat-carousel--${this.uuid}`;
    }

    update_panel_links(current_index) {
        // Mark the links pointing to the current panel.
        for (const { link, index } of this.panel_links) {
            link.classList.toggle("current", index === current_index);
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
