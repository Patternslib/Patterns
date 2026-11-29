import $ from "jquery";
import Pattern from "./auto-scale";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-auto-scale", function () {
    beforeEach(function () {
        // jsdom has no layout. Mock the element size.
        jest.spyOn($.fn, "outerWidth").mockReturnValue(100);
        jest.spyOn($.fn, "outerHeight").mockReturnValue(50);
    });

    afterEach(function () {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    it("Scales the element to the width of the container.", async function () {
        document.body.innerHTML = `
            <div class="container" style="width: 200px; height: 400px">
                <div class="pat-auto-scale" data-pat-auto-scale="method: scale"></div>
            </div>
        `;
        const el = document.querySelector(".pat-auto-scale");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el["pattern-autoscale"]).toBe(instance);
        expect(el.style.transform).toBe("scale(2)");
        expect(el.classList.contains("scaled")).toBe(true);
        const wrapper = el.parentElement;
        expect(wrapper.classList.contains("auto-scale-wrapper")).toBe(true);
        expect(wrapper.style.width).toBe("200px");
        expect(wrapper.style.height).toBe("100px");
    });

    it("Respects the size and max-width options.", async function () {
        document.body.innerHTML = `
            <div class="container" style="width: 200px; height: 400px">
                <div class="pat-auto-scale"
                     data-pat-auto-scale="method: scale; size: height; max-height: 100"></div>
            </div>
        `;
        const el = document.querySelector(".pat-auto-scale");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        // available height 400 limited to 100, element height 50.
        expect(el.style.transform).toBe("scale(2)");
    });

    it("Forces the scale method if zoom is not supported.", async function () {
        jest.spyOn(utils, "checkCSSFeature").mockReturnValue(false);
        document.body.innerHTML = `
            <div class="container" style="width: 200px; height: 400px">
                <div class="pat-auto-scale" data-pat-auto-scale="method: zoom"></div>
            </div>
        `;
        const el = document.querySelector(".pat-auto-scale");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(instance.options.method).toBe("scale");
        expect(el.style.transform).toBe("scale(2)");
    });

    it("Uses the zoom method if supported.", async function () {
        jest.spyOn(utils, "checkCSSFeature").mockReturnValue(true);
        document.body.innerHTML = `
            <div class="container" style="width: 200px; height: 400px">
                <div class="pat-auto-scale" data-pat-auto-scale="method: zoom"></div>
            </div>
        `;
        const el = document.querySelector(".pat-auto-scale");
        const spy_css = jest.spyOn($.fn, "css");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(instance.options.method).toBe("zoom");
        expect(spy_css).toHaveBeenCalledWith("zoom", 2);
        expect(el.parentElement.classList.contains("auto-scale-wrapper")).toBe(false);
    });

    it("Rescales on window resize and pat-update events.", async function () {
        document.body.innerHTML = `
            <div class="container" style="width: 200px; height: 400px">
                <div class="pat-auto-scale" data-pat-auto-scale="method: scale"></div>
            </div>
        `;
        const el = document.querySelector(".pat-auto-scale");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        const spy_scale = jest.spyOn(instance, "scale");

        window.dispatchEvent(new Event("resize"));
        await utils.timeout(260); // debounce
        expect(spy_scale).toHaveBeenCalledTimes(1);

        $(document.body).trigger("pat-update");
        await utils.timeout(260); // debounce
        expect(spy_scale).toHaveBeenCalledTimes(2);

        document.body.dispatchEvent(events.update_event({}));
        await utils.timeout(260); // debounce
        expect(spy_scale).toHaveBeenCalledTimes(3);
    });

    it("Does not rescale anymore after destroy.", async function () {
        document.body.innerHTML = `
            <div class="container" style="width: 200px; height: 400px">
                <div class="pat-auto-scale" data-pat-auto-scale="method: scale"></div>
            </div>
        `;
        const el = document.querySelector(".pat-auto-scale");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        const spy_scale = jest.spyOn(instance, "scale");

        // Trigger a debounced rescale before destroying.
        window.dispatchEvent(new Event("resize"));

        document.querySelector(".container").remove();
        await utils.timeout(1); // wait for the automatic destroy.
        expect(instance.destroyed).toBe(true);
        expect(el["pattern-autoscale"]).toBeUndefined();

        window.dispatchEvent(new Event("resize"));
        $(document).trigger("pat-update");
        await utils.timeout(260); // debounce
        expect(spy_scale).not.toHaveBeenCalled();
    });
});
