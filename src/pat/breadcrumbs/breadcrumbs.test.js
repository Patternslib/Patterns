import $ from "jquery";
import events from "../../core/events";
import Pattern from "./breadcrumbs";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-breadcrumbs", function () {
    beforeEach(function () {
        // Disable jQuery animations.
        $.fx.off = true;
    });

    afterEach(function () {
        document.body.innerHTML = "";
        $.fx.off = false;
        jest.restoreAllMocks();
    });

    it("1 - Wraps the content and adds a shift control.", async function () {
        document.body.innerHTML = `
            <nav class="pat-breadcrumbs">
                <a href="#1">one</a>
                <a href="#2">two</a>
            </nav>
        `;
        const pattern_el = document.querySelector(".pat-breadcrumbs");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        const content = pattern_el.querySelector(".pat-breadcrumbs-content");
        expect(content).toBeTruthy();
        expect(content.querySelectorAll("a").length).toBe(2);
        // In jsDOM the elements do not have any width. Each child adds a
        // buffer of 5px.
        expect(content.style.width).toBe("10px");

        const ctrl = pattern_el.querySelector(".button.shift");
        expect(ctrl).toBeTruthy();
        expect(pattern_el.firstElementChild).toBe(ctrl);

        // The content is wider than the available space (-100px).
        expect(pattern_el.classList.contains("shifting")).toBe(true);
    });

    it("2 - Recalculates the width on pat-breadcrumbs-changed.", async function () {
        document.body.innerHTML = `
            <nav class="pat-breadcrumbs">
                <a href="#1">one</a>
            </nav>
        `;
        const pattern_el = document.querySelector(".pat-breadcrumbs");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        const content = pattern_el.querySelector(".pat-breadcrumbs-content");
        expect(content.style.width).toBe("5px");

        content.append(document.createElement("a"));
        $(pattern_el).trigger("pat-breadcrumbs-changed");
        expect(content.style.width).toBe("10px");
    });

    it("3 - Recalculates the shifting on window resize.", async function () {
        document.body.innerHTML = `
            <nav class="pat-breadcrumbs">
                <a href="#1">one</a>
            </nav>
        `;
        const pattern_el = document.querySelector(".pat-breadcrumbs");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        expect(pattern_el.classList.contains("shifting")).toBe(true);

        // Make enough space available.
        jest.spyOn($.fn, "innerWidth").mockImplementation(() => 1000);
        window.dispatchEvent(new Event("resize"));
        expect(pattern_el.classList.contains("shifting")).toBe(false);
    });

    describe("4 - Destroy", function () {
        it("4.1 - removes the event listeners.", async function () {
            document.body.innerHTML = `
                <nav class="pat-breadcrumbs">
                    <a href="#1">one</a>
                </nav>
            `;
            const pattern_el = document.querySelector(".pat-breadcrumbs");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            instance.destroy();
            expect(pattern_el["pattern-breadcrumbs"]).toBeUndefined();

            const spy_inner_width = jest.spyOn($.fn, "innerWidth");
            window.dispatchEvent(new Event("resize"));
            $(pattern_el).trigger("pat-breadcrumbs-changed");
            expect(spy_inner_width).not.toHaveBeenCalled();

            const ctrl = pattern_el.querySelector(".button.shift");
            expect($._data(ctrl, "events")).toBeUndefined();
        });

        it("4.2 - is destroyed when the element is removed from the DOM.", async function () {
            document.body.innerHTML = `
                <nav class="pat-breadcrumbs">
                    <a href="#1">one</a>
                </nav>
            `;
            const pattern_el = document.querySelector(".pat-breadcrumbs");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            const spy_inner_width = jest.spyOn($.fn, "innerWidth");
            pattern_el.remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);

            window.dispatchEvent(new Event("resize"));
            expect(spy_inner_width).not.toHaveBeenCalled();
        });
    });
});
