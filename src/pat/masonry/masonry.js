/**
 * Patternslib pattern for Masonry
 * Copyright 2015 Syslab.com GmBH
 */
import $ from "jquery";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import { BasePattern } from "../../core/basepattern";
import dom from "../../core/dom";
import registry from "../../core/registry";
import utils from "../../core/utils";

// Lazy loading modules.
let Masonry;

const log = logging.getLogger("pat.masonry");

export const parser = new Parser("masonry");
// parser.addArgument("stagger", "");
parser.addArgument("column-width");
parser.addArgument("container-style", '{ "position": "relative" }');
parser.addArgument("gutter");
parser.addArgument("is-fit-width", false);
parser.addArgument("is-horizontal-order", false); // preserve horizontal order.
parser.addArgument("is-origin-left", true);
parser.addArgument("is-origin-top", true);
parser.addArgument("is-percent-position", false); // set item positions in percent values. items will not transition on resize.
parser.addArgument("is-resize", true); // adjust sizes and position on resize.
parser.addArgument("item-selector", ".item");
parser.addArgument("stamp", "");
parser.addArgument("transition-duration", "0.4s");

// is-* are masonry v3 options, here we add v4 style names.
// we keep the is-* as there is special support with options parsing.
parser.addAlias("fit-width", "is-fit-width");
parser.addAlias("origin-left", "is-origin-left");
parser.addAlias("origin-top", "is-origin-top");
parser.addAlias("horizontal-order", "is-horizontal-order");
parser.addAlias("percent-position", "is-percent-position");
parser.addAlias("resize", "is-resize");

class Pattern extends BasePattern {
    static name = "masonry";
    static trigger = ".pat-masonry";
    static parser = parser;

    msnry = null;
    observer = null;
    abort_controller = null;

    async init() {
        Masonry = (await import("masonry-layout")).default;
        if (this.destroyed) {
            return;
        }

        this.$el = $(this.el);

        // Initialize
        this.initMasonry();

        // Used to stop listening for loaded media on destroy.
        this.abort_controller = new AbortController();
        const signal = this.abort_controller.signal;

        // Re-layout whenever an image or video within has been loaded.
        // This also catches elements which are added later.
        dom.on_media_loaded(this.el, () => this.quicklayout(), { signal });
        // When all images are loaded, do a full layout which sets the
        // ``masonry-ready`` class.
        dom.images_loaded(this.el, { signal })
            .then(() => this.layout())
            .catch(() => {
                // Aborted on destroy.
            });

        // Update if something gets injected inside the pat-masonry.
        // These events are triggered via jQuery, so we need to listen via
        // jQuery.
        const debounced_update = utils.debounce(() => {
            if (!this.destroyed) {
                this.update();
            }
        }, 100);
        const debounced_quicklayout_on_update = utils.debounce(() => {
            if (!this.destroyed) {
                this.quicklayout();
            }
        }, 200);
        this.$el
            .on(`patterns-injected.${this.event_namespace}`, debounced_update)
            .on(`pat-update.${this.event_namespace}`, debounced_quicklayout_on_update);

        const debounced_quicklayout = utils.debounce(() => {
            if (!this.destroyed) {
                this.quicklayout();
            }
        }, 400);
        this.observer = new MutationObserver(debounced_quicklayout);
        /* Explicitly not including style. We assume style is set dynamically only by scripts and we do all our controlled changes through classes.
           That way we avoid masonry to react on its own style calculation */
        this.observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: false,
            attributeOldValue: true,
            attributes: true,
            attributeFilter: ["class"],
        });
    }

    get event_namespace() {
        return `pat-masonry--${this.uuid}`;
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.observer?.disconnect();
        this.abort_controller?.abort();
        this.$el?.off(`.${this.event_namespace}`);
        this.msnry?.destroy();
        this.msnry = null;
        super.destroy();
    }

    initMasonry() {
        let container_style;
        try {
            container_style = JSON.parse(this.options.containerStyle);
        } catch {
            container_style = { position: "relative" };
            log.warn(
                "Invalid value passed in as containerStyle. Needs to " +
                    "be valid JSON so that it can be converted to an object for Masonry.",
            );
        }
        this.msnry = new Masonry(this.el, {
            columnWidth: this.getTypeCastedValue(this.options.columnWidth),
            containerStyle: container_style,
            fitWidth: this.options.is["fit-width"],
            gutter: this.getTypeCastedValue(this.options.gutter),
            horizontalOrder: this.options.is["horizontal-order"],
            initLayout: false,
            itemSelector: this.options.itemSelector,
            originLeft: this.options.is["origin-left"],
            originTop: this.options.is["origin-top"],
            percentPosition: this.options.is["percent-position"],
            resize: this.options.is["resize"],
            stamp: this.options.stamp,
            transitionDuration: this.options.transitionDuration,
        });
    }

    update() {
        this.msnry.remove();
        this.initMasonry();
        this.layout();
    }

    quicklayout() {
        if (!this.msnry) {
            // Not initialized yet or already destroyed.
            return;
        }
        // call masonry layout on the children before calling it on this element
        for (const child of this.el.querySelectorAll(".pat-masonry")) {
            child["pattern-masonry"]?.quicklayout();
        }
        this.msnry.layout();
    }

    layout() {
        if (!this.msnry) {
            // Not initialized yet or already destroyed.
            return;
        }
        this.el.classList.remove("masonry-ready");
        this.msnry.once("layoutComplete", () => {
            this.el.classList.add("masonry-ready");
        });
        this.msnry.layout();
        this.quicklayout();
    }

    getTypeCastedValue(original) {
        const val = Number(original);
        return isNaN(val) ? original || 0 : val;
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
