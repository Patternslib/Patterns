// pat-gallery - A gallery pattern.
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import dom from "../../core/dom";
import logging from "../../core/logging";
import registry from "../../core/registry";
import utils from "../../core/utils";

const log = logging.getLogger("pat.gallery");

export const parser = new Parser("gallery");
parser.addArgument("item-selector", "a"); // selector for anchor element, which is added to the gallery.
parser.addArgument("loop", true);
parser.addArgument("scale-method", "fit", ["fit", "fitNoUpscale", "zoom"]);
parser.addArgument("delay", 30000);
parser.addArgument("effect-duration", 250);

let PhotoSwipe;
let PhotoSwipeUI;

class Pattern extends BasePattern {
    static name = "gallery";
    static trigger = ".pat-gallery";
    static parser = parser;

    orig_body_overflow = "auto";
    images = [];
    image_wrapper_els = [];
    observer = null;
    gallery = null;

    async init() {
        if (window.__patternslib_import_styles) {
            import("photoswipe/dist/photoswipe.css");
            import("photoswipe/dist/default-skin/default-skin.css");
        }
        PhotoSwipe = (await import("photoswipe")).default;
        PhotoSwipeUI = (await import("photoswipe/dist/photoswipe-ui-default")).default; // prettier-ignore

        this.template = await this.get_template();
        if (this.destroyed) {
            return;
        }

        this.observer = new MutationObserver(this.initialize_trigger.bind(this));
        this.observer.observe(this.el, {
            subtree: true,
            childList: true,
        });

        this.initialize_trigger();
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.observer?.disconnect();
        // Do not close an open gallery overlay. It lives outside of the
        // pattern element and is independent of it. E.g. a gallery trigger in
        // a pat-tooltip opens the overlay and closes the tooltip, which
        // removes - and destroys - this pattern right after opening it.
        super.destroy();
    }

    async get_template() {
        // Check for already defined templates.
        let template = document.querySelector(
            ".pat-gallery__template-wrapper, #photoswipe-template",
        );
        // Otherwise, use default template.
        if (!template) {
            const raw_template = (await import("./template.html")).default;
            template = document.createElement("div");
            template.setAttribute("class", "pat-gallery__template-wrapper");
            template.setAttribute("hidden", "");
            template.innerHTML = raw_template;
            document.body.appendChild(template);
        }
        return template;
    }

    pswp_options() {
        return {
            scaleMode: this.options.scaleMethod,
            loop: this.options.loop,
            slideshowDelay: this.options.delay,
            hideAnimationDuration: this.options.effectDuration,
            showAnimationDuration: this.options.effectDuration,
            pinchToClose: false,
            closeOnScroll: false,
            // Fix reload on gallery close which was induced by a history back call.
            history: false,
        };
    }

    initialize_trigger() {
        const image_wrapper_els = dom.querySelectorAllAndMe(
            this.el,
            this.options.itemSelector,
        );
        this.image_wrapper_els = [...image_wrapper_els];
        this.images = this.image_wrapper_els.map((it) => {
            this.add_event_listener(
                it,
                "click",
                "image-handler",
                this.initialize_gallery.bind(this),
            );

            const src =
                it.getAttribute("href") ||
                it.getAttribute("src") ||
                it.querySelector("img")?.getAttribute("src");
            const title =
                it.getAttribute("title") ||
                it.querySelector("img")?.getAttribute("title");

            return {
                w: 0,
                h: 0,
                src: src,
                title: title,
            };
        });
    }

    initialize_gallery(e) {
        const trigger_el = e.currentTarget;

        this.template.removeAttribute("hidden");

        const pswp_el = dom.querySelectorAllAndMe(this.template, ".pswp")?.[0];
        if (!pswp_el) {
            log.warn("No photoswipe template found.");
        }

        // Now - when all is set - prevent default action.
        e.preventDefault();

        // Get the index of the clicked gallery item in the list of images.
        const index = Math.max(this.image_wrapper_els.indexOf(trigger_el), 0);

        const pswp_options = this.pswp_options();
        pswp_options.index = index; // start at clicked image

        const gallery = new PhotoSwipe(pswp_el, PhotoSwipeUI, this.images, pswp_options);
        this.gallery = gallery;

        // Set when the gallery is closing or destroyed. Images might finish
        // loading afterwards and must not update the closed gallery.
        let closed = false;
        const on_closed = () => {
            closed = true;
        };
        gallery.listen("close", on_closed);
        gallery.listen("destroy", on_closed);

        const gallery_reinit_sizes_debouncer = utils.debounce(() => {
            if (closed) {
                return;
            }
            gallery.updateSize(true); // reinit Items
        }, 50);

        gallery.listen("gettingData", function (index, item) {
            // Workaround for the fact that we don't know the image sizes.
            // https://github.com/dimsemenov/PhotoSwipe/issues/796
            if (item.w < 1 || item.h < 1) {
                // unknown size
                const img = new Image();
                img.onload = (_e) => {
                    const img_el = _e.target;
                    // will get size after load
                    item.w = img_el.width; // set image width
                    item.h = img_el.height; // set image height
                    item.needsUpdate = true;
                    gallery_reinit_sizes_debouncer(); // debounce to not land in a re-init loop.
                };
                img.src = item.src; // let's download image
            }
        });

        gallery.listen("initialZoomInEnd", () => {
            // don't show body scrollbars when overlay is open
            this.orig_body_overflow = dom.get_css_value(document.body, "overflow");
            document.body.style.overflow = "hidden";
        });

        gallery.listen("destroy", () => {
            // show original overlay value on body after closing
            document.body.style.overflow = this.orig_body_overflow;
            this.template.setAttribute("hidden", "");
            if (this.gallery === gallery) {
                this.gallery = null;
            }
        });

        gallery.init();
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
