import $ from "jquery";
import Pattern from "./carousel--implementation";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-carousel", function () {
    beforeEach(async function () {
        // Load slick before setting up any spies on it.
        await import("slick-carousel");
    });

    afterEach(function () {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    describe("init", function () {
        it("Default options 1", async () => {
            document.body.innerHTML = `
                <ul class="pat-carousel">
                    <li>Panel 1</li>
                    <li>Panel 2</li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");
            const spy_slick = jest.spyOn($.fn, "slick");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(spy_slick).toHaveBeenCalled();

            const options = spy_slick.mock.calls[0][0];
            expect(options.autoplay).toBe(false);
            expect(options.autoplaySpeed).toBe(1000);
            expect(options.speed).toBe(500);
            expect(options.adaptiveHeight).toBe(false);
            expect(options.arrows).toBe(true);
            expect(options.slidesToShow).toBe(1);
            expect(options.slidesToScroll).toBe(1);
            expect(options.dots).toBe(true);
            expect(options.appendDots).toBe(undefined);
        });

        it("Default options 2 (DOM test)", async () => {
            document.body.innerHTML = `
                <ul class="pat-carousel">
                    <li>Panel 1</li>
                    <li>Panel 2</li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // has been initialized
            expect(el.classList.contains("slick-initialized")).toBe(true);
            expect(el["pattern-carousel"]).toBe(instance);

            // arrows created
            expect(el.querySelectorAll(".slick-arrow").length).toBe(2);

            // navigation dots created
            expect(el.querySelectorAll(".slick-dots").length).toBe(1);
        });

        it("Tweak options via DOM", async () => {
            document.body.innerHTML = `
                <ul class="pat-carousel"
                    data-pat-carousel="auto-play: true; auto-play-speed: 345; height: adaptive">
                    <li>Panel 1</li>
                    <li>Panel 2</li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");
            const spy_slick = jest.spyOn($.fn, "slick");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(spy_slick).toHaveBeenCalled();
            const options = spy_slick.mock.calls[0][0];
            expect(options.autoplay).toBe(true);
            expect(options.autoplaySpeed).toBe(345);
            expect(options.adaptiveHeight).toBe(true);

            // Stop the autoplay timer.
            instance.destroy();
        });

        it("Recalculates the dimensions after images have been loaded.", async () => {
            document.body.innerHTML = `
                <ul class="pat-carousel">
                    <li><img src="a.png" /></li>
                    <li><img src="b.png" /></li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Initialized immediately, without waiting for images.
            expect(el.classList.contains("slick-initialized")).toBe(true);

            const spy_slick = jest.spyOn($.fn, "slick");
            const images = el.querySelectorAll("img");
            images[0].dispatchEvent(new Event("load"));
            images[1].dispatchEvent(new Event("error"));
            await utils.timeout(150); // debounce

            // Debounced, only called once.
            expect(spy_slick).toHaveBeenCalledTimes(1);
            expect(spy_slick).toHaveBeenCalledWith("setPosition");
        });

        it("Recalculates the dimensions after a video has loaded its metadata, but not for other elements.", async () => {
            document.body.innerHTML = `
                <ul class="pat-carousel">
                    <li><video src="a.mp4"></video></li>
                    <li><iframe src="about:blank"></iframe></li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const spy_slick = jest.spyOn($.fn, "slick");

            el.querySelector("iframe").dispatchEvent(new Event("load"));
            await utils.timeout(150); // debounce
            expect(spy_slick).not.toHaveBeenCalled();

            el.querySelector("video").dispatchEvent(new Event("loadedmetadata"));
            await utils.timeout(150); // debounce
            expect(spy_slick).toHaveBeenCalledTimes(1);
            expect(spy_slick).toHaveBeenCalledWith("setPosition");
        });
    });

    describe("Panel links", () => {
        it("Jumps to the linked panel and marks the links of the current panel.", async () => {
            document.body.innerHTML = `
                <p>
                    <a class="link1" href="#panel1">Panel 1</a>
                    <a class="link3" href="#panel3">Panel 3</a>
                    <a class="link3-2" href="#panel3">Panel 3, again</a>
                </p>
                <ul class="pat-carousel" data-pat-carousel="speed: 0">
                    <li id="panel1">Panel 1</li>
                    <li id="panel2">Panel 2</li>
                    <li id="panel3">Panel 3</li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");
            const link1 = document.querySelector(".link1");
            const link3 = document.querySelector(".link3");
            const link3_2 = document.querySelector(".link3-2");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // The first panel is shown initially.
            expect(link1.classList.contains("current")).toBe(true);
            expect(link3.classList.contains("current")).toBe(false);
            expect(link3_2.classList.contains("current")).toBe(false);

            const click = new Event("click", { cancelable: true });
            link3.dispatchEvent(click);
            await utils.timeout(1);

            expect(click.defaultPrevented).toBe(true);
            expect($(el).slick("slickCurrentSlide")).toBe(2);
            expect(link1.classList.contains("current")).toBe(false);
            expect(link3.classList.contains("current")).toBe(true);
            expect(link3_2.classList.contains("current")).toBe(true);

            link1.dispatchEvent(new Event("click", { cancelable: true }));
            await utils.timeout(1);

            expect($(el).slick("slickCurrentSlide")).toBe(0);
            expect(link1.classList.contains("current")).toBe(true);
            expect(link3.classList.contains("current")).toBe(false);
        });
    });

    describe("Lazy loading", () => {
        it("Lazy loads images with a data-src attribute.", async () => {
            document.body.innerHTML = `
                <ul class="pat-carousel">
                    <li><img data-src="a.png" /></li>
                    <li><img data-src="b.png" /></li>
                    <li><img data-src="c.png" /></li>
                </ul>
            `;
            const el = document.querySelector(".pat-carousel");

            // jsdom does not load images. Record which images slick loads.
            const requested = [];
            const orig_create_element = document.createElement.bind(document);
            jest.spyOn(document, "createElement").mockImplementation((tag, ...args) => {
                const created = orig_create_element(tag, ...args);
                if (tag === "img") {
                    requested.push(created);
                }
                return created;
            });

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const images = el.querySelectorAll("img");
            // The data-src attributes were converted for slick.
            expect(images[0].hasAttribute("data-src")).toBe(false);
            expect(images[2].getAttribute("data-lazy")).toBe("c.png");

            // The image of the current panel is loaded, the others are not.
            const requested_src = requested.map((img) => img.getAttribute("src"));
            expect(requested_src).toContain("a.png");
            expect(requested_src).not.toContain("c.png");

            // After loading, the image source is set.
            $.fx.off = true;
            requested.find((img) => img.getAttribute("src") === "a.png").onload();
            $.fx.off = false;
            expect(images[0].getAttribute("src")).toBe("a.png");
            expect(images[0].hasAttribute("data-lazy")).toBe(false);
            expect(images[2].hasAttribute("src")).toBe(false);
        });
    });

    describe("destroy", () => {
        it("Cleans up when destroyed.", async () => {
            document.body.innerHTML = `
                <a class="link2" href="#panel2">Panel 2</a>
                <div class="wrapper">
                    <ul class="pat-carousel">
                        <li id="panel1"><img src="a.png" /></li>
                        <li id="panel2">Panel 2</li>
                    </ul>
                </div>
            `;
            const el = document.querySelector(".pat-carousel");
            const link2 = document.querySelector(".link2");
            const img = el.querySelector("img");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const spy_slick = jest.spyOn($.fn, "slick");

            document.querySelector(".wrapper").remove();
            await utils.timeout(1); // wait for the automatic destroy.

            expect(instance.destroyed).toBe(true);
            expect(el["pattern-carousel"]).toBeUndefined();
            expect(spy_slick).toHaveBeenCalledWith("unslick");
            expect(el.classList.contains("slick-initialized")).toBe(false);

            spy_slick.mockClear();

            // The panel links do not work anymore.
            const click = new Event("click", { cancelable: true });
            link2.dispatchEvent(click);
            expect(click.defaultPrevented).toBe(false);

            // No recalculation after media loaded.
            img.dispatchEvent(new Event("load"));
            await utils.timeout(150); // debounce
            expect(spy_slick).not.toHaveBeenCalled();
        });
    });
});
