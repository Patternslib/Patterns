/**
 * Patterns slides - Automatic and customised slideshows.
 *
 * Copyright 2013 Simplon B.V. - Wichert Akkerman
 */
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import registry from "../../core/registry";
import utils from "../../core/utils";

class Pattern extends BasePattern {
    static name = "slides";
    static trigger = ".pat-slides";

    presentation = null;

    async init() {
        if (!this.el.querySelector(".slide")) {
            // no slides, nothing to do.
            return;
        }
        await import("slides/src/slides"); // loads ``Presentation`` globally.
        if (this.destroyed) {
            return;
        }

        const parameters = new URL(window.location.href).searchParams;
        const requested_ids = this._collapse_ids(parameters.getAll("slides"));
        if (requested_ids.length) {
            this._remove_slides(requested_ids);
        }

        this.presentation = new window.Presentation(this.el);

        this.add_event_listener(this.el, "SlideDisplay", "slide-display", (event) =>
            this._onSlideDisplay(event),
        );
        this.add_event_listener(this.el, "SlideHide", "slide-hide", (event) =>
            this._onSlideHide(event),
        );

        // Rescan the slides when new content is injected into the slideshow.
        // The ``patterns-injected`` event is triggered via jQuery, so we need
        // to listen via jQuery.
        const debounced_reset = utils.debounce(() => {
            if (!this.destroyed) {
                this._reset();
            }
        }, 100);
        $(this.el).on(`patterns-injected.${this.event_namespace}`, debounced_reset);
    }

    get event_namespace() {
        return `pat-slides--${this.uuid}`;
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        $(this.el).off(`.${this.event_namespace}`);
        if (this.presentation?.running) {
            // Stop a running presentation, which removes its global event
            // listeners.
            this.presentation.stop();
        }
        this.presentation = null;
        super.destroy();
    }

    _onSlideDisplay(event) {
        const slide = event.detail.slide.element;
        for (const video of slide.querySelectorAll("video")) {
            if (video.paused) {
                video.currentTime = 0;
                video.play();
            }
        }
    }

    _onSlideHide(event) {
        const slide = event.detail.slide.element;
        for (const video of slide.querySelectorAll("video")) {
            if (!video.paused) {
                video.pause();
            }
        }
    }

    _collapse_ids(params) {
        let ids = [];
        params.forEach(function (param) {
            if (param)
                ids = ids.concat(
                    param.split(",").filter(function (id) {
                        return !!id;
                    }),
                );
        });
        return ids;
    }

    _remove_slides(ids) {
        for (const slide of this.el.querySelectorAll(".slide[id]")) {
            if (!ids.includes(slide.id)) {
                slide.remove();
            }
        }
    }

    _reset() {
        this.presentation?.scan();
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
