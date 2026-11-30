import Pattern from "./gallery--implementation";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

const mock_pswp_options = (instance) => {
    // Make PhotoSwipe work in jsdom, which has no layout:
    // Disable the animations and define a viewport and image sizes.
    jest.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1000);
    jest.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(1000);
    for (const image of instance.images) {
        image.w = 100;
        image.h = 100;
    }
    const orig_pswp_options = instance.pswp_options.bind(instance);
    return jest.spyOn(instance, "pswp_options").mockImplementation(() => ({
        ...orig_pswp_options(),
        showAnimationDuration: 0,
        hideAnimationDuration: 0,
    }));
};

describe("pat-gallery", function () {
    beforeEach(function () {
        document.body.innerHTML = "";
    });

    afterEach(function () {
        document.body.innerHTML = "";
        document.body.style.overflow = "";
        jest.restoreAllMocks();
    });

    describe("Gallery tests", function () {
        it("Basic initialization", async function () {
            document.body.innerHTML = `
              <section
                  class="pat-gallery"
                  data-pat-gallery="item-selector: a">
                <a class="a1" href="full-1.jpg" title="title a1">
                  <img src="thumb-1.jpg" title="title img1" />
                </a>

                <a class="a2" href="full-2.jpg">
                  <img src="thumb-2.jpg" title="title img2" />
                </a>
              </section>
            `;
            const el = document.querySelector(".pat-gallery");

            const instance = new Pattern(el);

            const spy_init_trigger = jest.spyOn(instance, "initialize_trigger");

            // Create a spy that prevents the actual PhotoSwipe initialization
            const spy_init_gallery = jest
                .spyOn(instance, "initialize_gallery")
                .mockImplementation((e) => {
                    e.preventDefault();
                    // Just return without initializing PhotoSwipe
                    return;
                });

            await events.await_pattern_init(instance);

            expect(spy_init_trigger).toHaveBeenCalled();
            expect(el["pattern-gallery"]).toBe(instance);

            expect(document.getElementById("photoswipe-template")).toBeTruthy();

            expect(instance.images).toEqual([
                { w: 0, h: 0, src: "full-1.jpg", title: "title a1" },
                { w: 0, h: 0, src: "full-2.jpg", title: "title img2" },
            ]);

            const ev = new Event("click");
            const spy_preventDefault = jest.spyOn(ev, "preventDefault");
            document.querySelector(".a1").dispatchEvent(ev);

            expect(spy_init_gallery).toHaveBeenCalled();
            expect(spy_preventDefault).toHaveBeenCalled();
        });

        it("Reinitializes when new items are added.", async function () {
            document.body.innerHTML = `
              <section
                  class="pat-gallery"
                  data-pat-gallery="item-selector: a">
                <a class="a1" href="full-1.jpg" title="title a1">
                  <img src="thumb-1.jpg" title="title img1" />
                </a>
              </section>
            `;
            const el = document.querySelector(".pat-gallery");

            const instance = new Pattern(el);

            const spy_init_trigger = jest.spyOn(instance, "initialize_trigger");

            // Create a spy that prevents the actual PhotoSwipe initialization
            const spy_init_gallery = jest
                .spyOn(instance, "initialize_gallery")
                .mockImplementation((e) => {
                    e.preventDefault();
                    // Just return without initializing PhotoSwipe
                    return;
                });

            await events.await_pattern_init(instance);

            expect(spy_init_trigger).toHaveBeenCalledTimes(1);

            const item = document.createElement("div");
            item.innerHTML = `
                <a class="a2" href="full-2.jpg">
                  <img src="thumb-2.jpg" />
                </a>
            `;

            el.appendChild(item.querySelector(".a2"));
            await utils.timeout(1); // wait for MutationObserver

            expect(spy_init_trigger).toHaveBeenCalledTimes(2);
            expect(instance.images.length).toBe(2);

            const ev = new Event("click");
            const spy_preventDefault = jest.spyOn(ev, "preventDefault");
            document.querySelector(".a2").dispatchEvent(ev);

            expect(spy_init_gallery).toHaveBeenCalled();
            expect(spy_preventDefault).toHaveBeenCalled();
        });

        it("Opens the gallery at the clicked item.", async function () {
            document.body.innerHTML = `
              <section
                  class="pat-gallery"
                  data-pat-gallery="item-selector: .item">
                <div class="item"><img src="thumb-1.jpg" /></div>
                <div class="item"><img src="thumb-2.jpg" /></div>
                <div class="item"><img src="thumb-3.jpg" /></div>
              </section>
            `;
            const el = document.querySelector(".pat-gallery");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const spy_pswp_options = mock_pswp_options(instance);

            el.querySelectorAll(".item")[2].dispatchEvent(new Event("click"));

            expect(spy_pswp_options).toHaveBeenCalledTimes(1);
            expect(instance.gallery).toBeTruthy();
            expect(instance.gallery.options.index).toBe(2);
            expect(instance.template.hasAttribute("hidden")).toBe(false);

            instance.gallery.close();
        });

        it("Updates the image sizes of an open gallery when an image loads.", async function () {
            document.body.innerHTML = `
              <section class="pat-gallery">
                <a class="a1" href="full-1.jpg"><img src="thumb-1.jpg" /></a>
              </section>
            `;
            const el = document.querySelector(".pat-gallery");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            mock_pswp_options(instance);
            // Unknown image size - the gallery loads the image to get it.
            instance.images[0].w = 0;
            instance.images[0].h = 0;

            const loading_images = [];
            jest.spyOn(window, "Image").mockImplementation(function () {
                const img = {};
                loading_images.push(img);
                return img;
            });

            el.querySelector(".a1").dispatchEvent(new Event("click"));
            const gallery = instance.gallery;
            const spy_update_size = jest.spyOn(gallery, "updateSize");

            for (const img of loading_images) {
                img.onload({ target: { width: 200, height: 100 } });
            }
            await utils.timeout(100); // Wait for the debounced size update.

            expect(spy_update_size).toHaveBeenCalledWith(true);
            expect(instance.images[0].w).toBe(200);
            expect(instance.images[0].h).toBe(100);

            gallery.close();
        });

        it("Does not update a closed gallery when an image loads late.", async function () {
            document.body.innerHTML = `
              <section class="pat-gallery">
                <a class="a1" href="full-1.jpg"><img src="thumb-1.jpg" /></a>
              </section>
            `;
            const el = document.querySelector(".pat-gallery");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            mock_pswp_options(instance);
            // Unknown image size - the gallery loads the image to get it.
            instance.images[0].w = 0;
            instance.images[0].h = 0;

            // Capture the images loaded by the gallery. jsdom does not load
            // images, so we fire onload manually.
            const loading_images = [];
            jest.spyOn(window, "Image").mockImplementation(function () {
                const img = {};
                loading_images.push(img);
                return img;
            });

            el.querySelector(".a1").dispatchEvent(new Event("click"));
            const gallery = instance.gallery;
            expect(loading_images.length).toBeGreaterThan(0);

            // Close the gallery before the image has loaded.
            gallery.close();
            await utils.timeout(1);
            expect(instance.gallery).toBe(null);

            const spy_update_size = jest.spyOn(gallery, "updateSize");
            const errors = [];
            const on_error = (e) => errors.push(e.error);
            window.addEventListener("error", on_error);

            // The image loads late.
            for (const img of loading_images) {
                img.onload({ target: { width: 100, height: 100 } });
            }
            await utils.timeout(100); // Wait for the debounced size update.
            window.removeEventListener("error", on_error);

            expect(spy_update_size).not.toHaveBeenCalled();
            expect(errors).toEqual([]);
        });
    });

    describe("Destroy", function () {
        it("Cleans up when destroyed.", async function () {
            document.body.innerHTML = `
              <section class="pat-gallery">
                <a class="a1" href="full-1.jpg"><img src="thumb-1.jpg" /></a>
              </section>
            `;
            const el = document.querySelector(".pat-gallery");
            const a1 = el.querySelector(".a1");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            mock_pswp_options(instance);

            // Open the gallery.
            a1.dispatchEvent(new Event("click"));
            const gallery = instance.gallery;
            expect(gallery).toBeTruthy();
            const spy_gallery_destroy = jest.spyOn(gallery, "destroy");
            const spy_disconnect = jest.spyOn(instance.observer, "disconnect");
            const spy_init_trigger = jest.spyOn(instance, "initialize_trigger");
            const spy_init_gallery = jest.spyOn(instance, "initialize_gallery");

            el.remove();
            await utils.timeout(1); // wait for the automatic destroy.

            expect(instance.destroyed).toBe(true);
            expect(el["pattern-gallery"]).toBeUndefined();
            expect(spy_disconnect).toHaveBeenCalledTimes(1);

            // An open gallery overlay stays open. It lives outside of the
            // pattern element and is independent of it. E.g. a gallery
            // trigger in a pat-tooltip opens the overlay and closes the
            // tooltip, which removes the gallery element.
            expect(spy_gallery_destroy).not.toHaveBeenCalled();
            expect(instance.template.hasAttribute("hidden")).toBe(false);

            // The overlay can still be closed.
            gallery.close();
            expect(spy_gallery_destroy).toHaveBeenCalledTimes(1);
            expect(instance.template.hasAttribute("hidden")).toBe(true);

            // No more reinitialization on changes.
            el.appendChild(document.createElement("a"));
            await utils.timeout(1);
            expect(spy_init_trigger).not.toHaveBeenCalled();

            // The click handler was removed.
            a1.dispatchEvent(new Event("click"));
            expect(spy_init_gallery).not.toHaveBeenCalled();
        });
    });
});
