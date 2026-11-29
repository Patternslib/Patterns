import Pattern from "./fullscreen";
import Pattern2 from "./fullscreen-close";
import events from "../../core/events";
import utils from "../../core/utils";
import screenfull from "screenfull";
import { jest } from "@jest/globals";

describe("Open in fullscreen", function () {
    let change_handlers;
    let orig_fullscreen_element;

    beforeEach(function () {
        document.body.innerHTML = `<div class="fs" id="fs"></div>`;
        change_handlers = new Set();
        // ``screenfull.isFullscreen`` checks ``document.fullscreenElement``,
        // which is mocked in the test setup.
        orig_fullscreen_element = document.fullscreenElement;
        document.fullscreenElement = null;
        jest.spyOn(screenfull, "request").mockImplementation((el) => {
            document.fullscreenElement = el;
        });
        jest.spyOn(screenfull, "exit").mockImplementation(() => {
            document.fullscreenElement = null;
        });
        jest.spyOn(screenfull, "on").mockImplementation((event, handler) =>
            change_handlers.add(handler),
        );
        jest.spyOn(screenfull, "off").mockImplementation((event, handler) =>
            change_handlers.delete(handler),
        );
    });

    afterEach(function () {
        document.body.innerHTML = "";
        document.fullscreenElement = orig_fullscreen_element;
        jest.restoreAllMocks();
    });

    const fire_change = () => {
        for (const handler of [...change_handlers]) {
            handler();
        }
    };

    it("Test 1: Define fullscreen element via href-target", async () => {
        const fs_el = document.querySelector("#fs");
        fs_el.innerHTML = `<a class="pat-fullscreen" href="#fs">Open in fullscreen</a>`;
        const pat_el = fs_el.querySelector(".pat-fullscreen");

        const instance = new Pattern(pat_el);
        await events.await_pattern_init(instance);
        expect(pat_el["pattern-fullscreen"]).toBe(instance);

        const click = new Event("click", { cancelable: true });
        pat_el.dispatchEvent(click);
        expect(click.defaultPrevented).toBe(true);
        expect(screenfull.request).toHaveBeenCalledWith(fs_el);
    });

    it("Test 2: data-attr configuration: selector and close-button", async () => {
        const fs_el = document.querySelector("#fs");
        fs_el.innerHTML = `
            <button class="pat-fullscreen"
                    data-pat-fullscreen="selector:.fs;close-button:show"
            >Open in fullscreen</button>
        `;
        const pat_el = fs_el.querySelector(".pat-fullscreen");

        const instance = new Pattern(pat_el);
        await events.await_pattern_init(instance);
        pat_el.click();
        expect(screenfull.request).toHaveBeenCalledWith(fs_el);

        const exit_el = fs_el.querySelector(".pat-fullscreen-close-fullscreen");
        expect(exit_el).toBeTruthy();
        exit_el.click();
        expect(screenfull.exit).toHaveBeenCalled();

        // The exit button is removed when leaving fullscreen.
        fire_change();
        expect(fs_el.querySelector(".pat-fullscreen-close-fullscreen")).toBe(null);
        expect(change_handlers.size).toBe(0);
    });

    it("Test 2.1: Opening fullscreen multiple times does not accumulate exit buttons or handlers", async () => {
        const fs_el = document.querySelector("#fs");
        fs_el.innerHTML = `
            <button class="pat-fullscreen"
                    data-pat-fullscreen="selector:.fs;close-button:show"
            >Open in fullscreen</button>
        `;
        const pat_el = fs_el.querySelector(".pat-fullscreen");

        const instance = new Pattern(pat_el);
        await events.await_pattern_init(instance);

        pat_el.click();
        fire_change(); // Entered fullscreen, the button stays.
        expect(fs_el.querySelectorAll(".pat-fullscreen-close-fullscreen").length).toBe(
            1,
        );

        // Leave fullscreen, e.g. via ESC.
        document.fullscreenElement = null;
        fire_change();
        expect(fs_el.querySelectorAll(".pat-fullscreen-close-fullscreen").length).toBe(
            0,
        );

        pat_el.click();
        expect(fs_el.querySelectorAll(".pat-fullscreen-close-fullscreen").length).toBe(
            1,
        );
        expect(change_handlers.size).toBe(1);

        // Leaving fullscreen again does not throw for already removed buttons.
        document.fullscreenElement = null;
        expect(fire_change).not.toThrow();
        expect(fs_el.querySelectorAll(".pat-fullscreen-close-fullscreen").length).toBe(
            0,
        );
        expect(change_handlers.size).toBe(0);
    });

    it("Test 3: Existing .close-fullscreen elements.", async () => {
        const fs_el = document.querySelector("#fs");
        fs_el.innerHTML = `
            <button class="pat-fullscreen" data-pat-fullscreen="selector:.fs">Open in fullscreen</button>
            <button class="close-fullscreen">Close fullscreen</button>
        `;
        const pat_el = fs_el.querySelector(".pat-fullscreen");
        const pat_close = fs_el.querySelector(".close-fullscreen");

        const instance = new Pattern(pat_el);
        await events.await_pattern_init(instance);
        pat_el.click();
        expect(screenfull.request).toHaveBeenCalled();

        const instance2 = new Pattern2(pat_close);
        await events.await_pattern_init(instance2);
        expect(pat_close["pattern-fullscreen-close"]).toBe(instance2);
        pat_close.click();
        expect(screenfull.exit).toHaveBeenCalled();
    });

    it("Test 4: No fullscreen element definition opens fullscreen on body.", async () => {
        const fs_el = document.querySelector("#fs");
        fs_el.innerHTML = `<button class="pat-fullscreen">Open in fullscreen</button>`;
        const pat_el = fs_el.querySelector(".pat-fullscreen");

        const instance = new Pattern(pat_el);
        await events.await_pattern_init(instance);
        pat_el.click();
        expect(screenfull.request).toHaveBeenCalledWith(document.body);
    });

    it("Test 5: Cleans up when destroyed.", async () => {
        const fs_el = document.querySelector("#fs");
        fs_el.innerHTML = `
            <div class="wrapper">
                <button class="pat-fullscreen"
                        data-pat-fullscreen="selector:.fs;close-button:show"
                >Open in fullscreen</button>
                <button class="close-fullscreen">Close fullscreen</button>
            </div>
        `;
        const pat_el = fs_el.querySelector(".pat-fullscreen");
        const pat_close = fs_el.querySelector(".close-fullscreen");

        const instance = new Pattern(pat_el);
        await events.await_pattern_init(instance);
        const instance2 = new Pattern2(pat_close);
        await events.await_pattern_init(instance2);

        pat_el.click();
        expect(change_handlers.size).toBe(1);

        fs_el.querySelector(".wrapper").remove();
        await utils.timeout(1); // wait for the automatic destroy.

        expect(instance.destroyed).toBe(true);
        expect(instance2.destroyed).toBe(true);
        expect(change_handlers.size).toBe(0);

        screenfull.request.mockClear();
        screenfull.exit.mockClear();
        pat_el.click();
        pat_close.click();
        expect(screenfull.request).not.toHaveBeenCalled();
        expect(screenfull.exit).not.toHaveBeenCalled();
    });
});
