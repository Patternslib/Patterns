import $ from "jquery";
import Pattern from "./masonry--implementation";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

const set_complete = (img) => {
    // jsdom does not load images. Mark them as loaded.
    Object.defineProperty(img, "complete", { value: true });
};

describe("pat-masonry", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    it("Sets class masonry-ready on the element after masonry has finished", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry" data-pat-masonry="transition-duration: 0">
                <div class="item"></div>
                <div class="item"></div>
            </div>
        `;
        const el = document.querySelector(".pat-masonry");
        expect(el.classList.contains("masonry-ready")).toBe(false);

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.classList.contains("masonry-ready")).toBe(true);
    });

    it("Waits for all images to be loaded before setting masonry-ready", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry" data-pat-masonry="transition-duration: 0">
                <div class="item"><img src="a.png" /></div>
                <div class="item"><img src="b.png" /></div>
            </div>
        `;
        const el = document.querySelector(".pat-masonry");
        const [img1, img2] = el.querySelectorAll("img");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        const spy_quicklayout = jest.spyOn(instance, "quicklayout");
        const spy_layout = jest.spyOn(instance, "layout");

        expect(el.classList.contains("masonry-ready")).toBe(false);

        // First image loaded - quick re-layout, but not ready yet.
        set_complete(img1);
        img1.dispatchEvent(new Event("load"));
        await utils.timeout(1); // wait a tick for async to settle.
        expect(spy_quicklayout).toHaveBeenCalled();
        expect(spy_layout).not.toHaveBeenCalled();
        expect(el.classList.contains("masonry-ready")).toBe(false);

        // Second image failed loading - full layout and ready.
        set_complete(img2);
        img2.dispatchEvent(new Event("error"));
        await utils.timeout(1); // wait a tick for async to settle.
        expect(spy_layout).toHaveBeenCalledTimes(1);
        expect(el.classList.contains("masonry-ready")).toBe(true);

        // Images loaded later only lead to a quick re-layout.
        spy_quicklayout.mockClear();
        img1.dispatchEvent(new Event("load"));
        await utils.timeout(1); // wait a tick for async to settle.
        expect(spy_quicklayout).toHaveBeenCalledTimes(1);
        expect(spy_layout).toHaveBeenCalledTimes(1);
    });

    it("Re-layouts when a video has loaded its metadata, but not for other elements", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry" data-pat-masonry="transition-duration: 0">
                <div class="item"><video src="a.mp4"></video></div>
                <div class="item"><iframe src="about:blank"></iframe></div>
            </div>
        `;
        const el = document.querySelector(".pat-masonry");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        await utils.timeout(1); // wait a tick for async to settle.
        const spy_quicklayout = jest.spyOn(instance, "quicklayout");

        el.querySelector("iframe").dispatchEvent(new Event("load"));
        expect(spy_quicklayout).not.toHaveBeenCalled();

        el.querySelector("video").dispatchEvent(new Event("loadedmetadata"));
        expect(spy_quicklayout).toHaveBeenCalledTimes(1);
    });

    it("Does not wait for lazy loading images", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry" data-pat-masonry="transition-duration: 0">
                <div class="item"><img src="a.png" loading="lazy" /></div>
            </div>
        `;
        const el = document.querySelector(".pat-masonry");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.classList.contains("masonry-ready")).toBe(true);
    });

    it("Does not accumulate layoutComplete event listeners", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry" data-pat-masonry="transition-duration: 0">
                <div class="item"></div>
            </div>
        `;
        const el = document.querySelector(".pat-masonry");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        instance.layout();
        instance.layout();
        instance.layout();

        expect(instance.msnry._events?.layoutComplete?.length || 0).toBe(0);
    });

    it("Calls quicklayout on nested masonry patterns", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry outer" data-pat-masonry="transition-duration: 0">
                <div class="item">
                    <div class="pat-masonry inner" data-pat-masonry="transition-duration: 0">
                        <div class="item"></div>
                    </div>
                </div>
            </div>
        `;
        const inner_el = document.querySelector(".inner");
        const outer_el = document.querySelector(".outer");

        const inner = new Pattern(inner_el);
        await events.await_pattern_init(inner);
        const outer = new Pattern(outer_el);
        await events.await_pattern_init(outer);

        expect(inner_el["pattern-masonry"]).toBe(inner);
        const spy_inner_quicklayout = jest.spyOn(inner, "quicklayout");
        outer.quicklayout();
        expect(spy_inner_quicklayout).toHaveBeenCalledTimes(1);
    });

    it("Cleans up when destroyed", async function () {
        document.body.innerHTML = `
            <div class="pat-masonry" data-pat-masonry="transition-duration: 0">
                <div class="item"><img src="a.png" /></div>
            </div>
        `;
        const el = document.querySelector(".pat-masonry");
        const img = el.querySelector("img");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const msnry = instance.msnry;
        const spy_msnry_destroy = jest.spyOn(msnry, "destroy");
        const spy_disconnect = jest.spyOn(instance.observer, "disconnect");
        const spy_quicklayout = jest.spyOn(instance, "quicklayout");
        const spy_layout = jest.spyOn(instance, "layout");
        const spy_update = jest.spyOn(instance, "update");

        el.remove();
        await utils.timeout(1); // wait for the automatic destroy.

        expect(instance.destroyed).toBe(true);
        expect(el["pattern-masonry"]).toBeUndefined();
        expect(spy_msnry_destroy).toHaveBeenCalledTimes(1);
        expect(spy_disconnect).toHaveBeenCalledTimes(1);
        expect(instance.msnry).toBe(null);

        // No more re-layouts on media load.
        set_complete(img);
        img.dispatchEvent(new Event("load"));
        await utils.timeout(1);
        expect(spy_quicklayout).not.toHaveBeenCalled();
        expect(spy_layout).not.toHaveBeenCalled();

        // No more updates on injection or pat-update events.
        $(el).trigger("patterns-injected");
        $(el).trigger("pat-update");
        await utils.timeout(250);
        expect(spy_update).not.toHaveBeenCalled();
        expect(spy_quicklayout).not.toHaveBeenCalled();
    });
});
