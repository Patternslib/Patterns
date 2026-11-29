import events from "../../core/events";
import Pattern from "./minimalpattern";

describe("pat-minimalpattern", function () {
    afterEach(function () {
        document.body.innerHTML = "";
    });

    it("1 - Changes the color on click.", async function () {
        document.body.innerHTML = `
            <div class="pat-minimalpattern"></div>
        `;
        const pattern_el = document.querySelector(".pat-minimalpattern");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        expect(pattern_el.getAttribute("style")).toBeFalsy();
        pattern_el.click();
        expect(pattern_el.getAttribute("style")).toBe("background-color: green;");
    });

    it("2 - Changes the color to the one specified on click.", async function () {
        document.body.innerHTML = `
            <div
                class="pat-minimalpattern"
                data-pat-minimalpattern="background-color: red;"
            ></div>
        `;
        const pattern_el = document.querySelector(".pat-minimalpattern");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        expect(pattern_el.getAttribute("style")).toBeFalsy();
        pattern_el.click();
        expect(pattern_el.getAttribute("style")).toBe("background-color: red;");
    });

    it("3 - Does not change the color after being destroyed.", async function () {
        document.body.innerHTML = `
            <div class="pat-minimalpattern"></div>
        `;
        const pattern_el = document.querySelector(".pat-minimalpattern");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        instance.destroy();
        expect(pattern_el["pattern-minimalpattern"]).toBeUndefined();

        pattern_el.click();
        expect(pattern_el.getAttribute("style")).toBeFalsy();
    });
});
