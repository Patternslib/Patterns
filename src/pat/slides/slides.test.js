import Pattern from "./slides";
import $ from "jquery";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

const SLIDES = `
    <div class="pat-slides">
        <div class="slide" id="slide1"><video></video></div>
        <div class="slide" id="slide2"></div>
        <div class="slide" id="slide3"></div>
        <div class="slide" id="slide4"></div>
    </div>
`;

describe("pat-slides", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        window.history.replaceState(null, "", "/");
        jest.restoreAllMocks();
    });

    describe("_collapse_ids", function () {
        let instance;
        beforeEach(function () {
            instance = new Pattern(document.createElement("div"));
        });

        it("Single id", function () {
            expect(instance._collapse_ids(["foo"])).toEqual(["foo"]);
        });

        it("Comma-separated list of ids", function () {
            expect(instance._collapse_ids(["foo,bar"])).toEqual(["foo", "bar"]);
        });

        it("Skip empty ids", function () {
            expect(instance._collapse_ids(["foo,,bar"])).toEqual(["foo", "bar"]);
        });

        it("Parameter without value", function () {
            expect(instance._collapse_ids([null])).toEqual([]);
        });

        it("Parameter with empty value", function () {
            expect(instance._collapse_ids([""])).toEqual([]);
        });

        it("Multiple parameters", function () {
            expect(instance._collapse_ids(["foo", "bar"])).toEqual(["foo", "bar"]);
        });
    });

    describe("_remove_slides", function () {
        it("Remove slides from DOM", function () {
            document.body.innerHTML = SLIDES;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            instance._remove_slides(["slide1", "slide3"]);
            const ids = [...el.querySelectorAll(".slide")].map((slide) => slide.id);
            expect(ids).toEqual(["slide1", "slide3"]);
        });
    });

    describe("init", function () {
        it("Does nothing without slides.", async function () {
            document.body.innerHTML = `<div class="pat-slides"></div>`;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(instance.presentation).toBe(null);
        });

        it("Creates a presentation.", async function () {
            document.body.innerHTML = SLIDES;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(el["pattern-slides"]).toBe(instance);
            expect(instance.presentation).toBeInstanceOf(window.Presentation);
            expect(instance.presentation.slides.length).toBe(4);
            expect(el.classList.contains("mode-list")).toBe(true);
        });

        it("Only keeps the slides from the URL filter.", async function () {
            window.history.replaceState(
                null,
                "",
                "/?slides=slide1,slide3&slides=slide4",
            );
            document.body.innerHTML = SLIDES;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const ids = [...el.querySelectorAll(".slide")].map((slide) => slide.id);
            expect(ids).toEqual(["slide1", "slide3", "slide4"]);
            expect(instance.presentation.slides.length).toBe(3);
        });

        it("Plays and pauses videos when a slide is shown or hidden.", async function () {
            document.body.innerHTML = SLIDES;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const slide = el.querySelector("#slide1");
            const video = slide.querySelector("video");
            let paused = true;
            jest.spyOn(video, "paused", "get").mockImplementation(() => paused);
            const spy_play = jest
                .spyOn(video, "play")
                .mockImplementation(() => (paused = false));
            const spy_pause = jest
                .spyOn(video, "pause")
                .mockImplementation(() => (paused = true));

            slide.dispatchEvent(
                new CustomEvent("SlideDisplay", {
                    bubbles: true,
                    detail: { slide: { element: slide } },
                }),
            );
            expect(spy_play).toHaveBeenCalledTimes(1);

            slide.dispatchEvent(
                new CustomEvent("SlideHide", {
                    bubbles: true,
                    detail: { slide: { element: slide } },
                }),
            );
            expect(spy_pause).toHaveBeenCalledTimes(1);
        });

        it("Rescans the slides after content was injected.", async function () {
            document.body.innerHTML = SLIDES;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const new_slide = document.createElement("div");
            new_slide.classList.add("slide");
            el.appendChild(new_slide);
            $(new_slide).trigger("patterns-injected");
            await utils.timeout(110); // debounce

            expect(instance.presentation.slides.length).toBe(5);
        });
    });

    describe("destroy", function () {
        it("Stops a running presentation and does not rescan anymore.", async function () {
            document.body.innerHTML = `<div class="wrapper">${SLIDES}</div>`;
            const el = document.querySelector(".pat-slides");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const presentation = instance.presentation;
            jest.spyOn(presentation, "_scaleDocument").mockImplementation(() => {});
            jest.spyOn(presentation, "_display").mockImplementation(() => {});
            jest.spyOn(presentation, "_applyScale").mockImplementation(() => {});
            presentation.start();
            expect(presentation.running).toBe(true);
            expect(document.body.classList.contains("slideshow-running")).toBe(true);

            const spy_scan = jest.spyOn(presentation, "scan");

            document.querySelector(".wrapper").remove();
            await utils.timeout(1); // wait for the automatic destroy.

            expect(instance.destroyed).toBe(true);
            expect(el["pattern-slides"]).toBeUndefined();
            expect(presentation.running).toBe(false);
            expect(presentation.events.listeners.length).toBe(0);
            expect(document.body.classList.contains("slideshow-running")).toBe(false);

            $(el).trigger("patterns-injected");
            await utils.timeout(110); // debounce
            expect(spy_scan).not.toHaveBeenCalled();
        });
    });
});
