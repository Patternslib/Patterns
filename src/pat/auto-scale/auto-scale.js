/**
 * Patterns autoscale - scale elements to fit available space
 *
 * Copyright 2012 Humberto Sermeno
 * Copyright 2013 Simplon B.V. - Wichert Akkerman
 */

import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import utils from "../../core/utils";

export const parser = new Parser("auto-scale");
parser.addArgument("method", "scale", ["scale", "zoom"]);
parser.addArgument("size", "width", ["width", "height", "contain", "cover"]);
parser.addArgument("min-width", 0);
parser.addArgument("max-width", 1000000);
parser.addArgument("min-height", 0);
parser.addArgument("max-height", 1000000);

class Pattern extends BasePattern {
    static name = "autoscale";
    static trigger = ".pat-auto-scale";
    static parser = parser;

    force_method = null;

    init() {
        this.$el = $(this.el);
        this._setup();
        if (this.force_method !== null) {
            this.options.method = this.force_method;
        }
        this.scale();
    }

    get event_namespace() {
        return `pat-autoscale--${this.uuid}`;
    }

    _setup() {
        if (!utils.checkCSSFeature("zoom")) {
            // See https://bugzilla.mozilla.org/show_bug.cgi?id=390936
            this.force_method = "scale";
        }
        const scaler = utils.debounce(() => {
            if (!this.destroyed) {
                this.scale();
            }
        }, 250);
        this.add_event_listener(window, "resize", "scale-on-resize", scaler);
        // ``pat-update`` is also triggered via jQuery, so we need to listen
        // via jQuery.
        $(document).on(`pat-update.${this.event_namespace}`, scaler);
        return this;
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        $(document).off(`.${this.event_namespace}`);
        super.destroy();
    }

    scale() {
        var available_space, scale, scaled_height, scaled_width, container;

        if (this.$el[0].tagName === "BODY") {
            container = this.$el[0];
        } else {
            if (this.$el.closest(".auto-scale-wrapper").length != 0) {
                container = this.$el.closest(".auto-scale-wrapper").parent()[0];
            } else {
                container = this.$el.parent()[0];
            }
        }
        if (!container) {
            // Element has not been added to the DOM yet.
            return;
        }

        var style = window.getComputedStyle(container);
        available_space = {
            width: parseInt(style.width, 10),
            height: parseInt(style.height, 10),
        };

        available_space.width = Math.min(available_space.width, this.options.max.width);
        available_space.width = Math.max(available_space.width, this.options.min.width);
        available_space.height = Math.min(
            available_space.height,
            this.options.max.height,
        );
        available_space.height = Math.max(
            available_space.height,
            this.options.min.height,
        );
        switch (this.options.size) {
            case "width":
                scale = available_space.width / this.$el.outerWidth();
                break;
            case "height":
                scale = available_space.height / this.$el.outerHeight();
                break;
            case "contain":
                // Fit entire content on area, allowing for extra space
                scale = Math.min(
                    available_space.width / this.$el.outerWidth(),
                    available_space.height / this.$el.outerHeight(),
                );
                break;
            case "cover":
                // Covert entire area, possible clipping
                scale = Math.max(
                    available_space.width / this.$el.outerWidth(),
                    available_space.height / this.$el.outerHeight(),
                );
                break;
            default:
                return;
        }

        scaled_height = this.$el.outerHeight() * scale;
        scaled_width = this.$el.outerWidth() * scale;

        switch (this.options.method) {
            case "scale":
                this.$el.css("transform", "scale(" + scale + ")");
                if (
                    this.$el.parent().attr("class") === undefined ||
                    (this.$el.parent().attr("class") != undefined &&
                        $.inArray(
                            "auto-scale-wrapper",
                            this.$el.parent().attr("class").split(/\s+/),
                        ) === -1)
                ) {
                    this.$el.wrap("<div class='auto-scale-wrapper'></div>");
                }
                this.$el.parent().height(scaled_height).width(scaled_width);
                break;
            case "zoom":
                this.$el.css("zoom", scale);
                break;
        }
        this.$el.addClass("scaled");
        return this;
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
