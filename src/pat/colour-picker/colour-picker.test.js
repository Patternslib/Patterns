import $ from "jquery";
import Pattern from "./colour-picker";
import events from "../../core/events";
import utils from "../../core/utils";

describe("pat-colour-picker", function () {
    afterEach(function () {
        document.body.innerHTML = "";
    });

    it("1 - Initializes the spectrum colour picker.", async function () {
        document.body.innerHTML = `
            <input type="color" class="pat-colour-picker" value="#ff0000" />
        `;
        const el = document.querySelector("input");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el["pattern-polyfill-color"]).toBe(instance);
        expect(document.querySelectorAll(".sp-replacer").length).toBe(1);
        expect(document.querySelectorAll(".sp-container").length).toBe(1);
        expect($(el).spectrum("get").toHexString()).toBe("#ff0000");
    });

    it("2 - Also works with the American spelling.", async function () {
        document.body.innerHTML = `
            <input type="color" class="pat-color-picker" />
        `;
        const el = document.querySelector("input");
        expect(el.matches(Pattern.trigger)).toBe(true);
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(document.querySelectorAll(".sp-replacer").length).toBe(1);
    });

    it("3 - Removes the spectrum colour picker on destroy.", async function () {
        document.body.innerHTML = `
            <input type="color" class="pat-colour-picker" />
        `;
        const el = document.querySelector("input");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        instance.destroy();

        expect(instance.destroyed).toBe(true);
        expect(el["pattern-polyfill-color"]).toBe(undefined);
        expect(document.querySelectorAll(".sp-replacer").length).toBe(0);
        expect(document.querySelectorAll(".sp-container").length).toBe(0);
    });

    it("4 - Is destroyed when the element is removed from the DOM.", async function () {
        document.body.innerHTML = `
            <div class="wrapper">
                <input type="color" class="pat-colour-picker" />
            </div>
        `;
        const el = document.querySelector("input");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        document.querySelector(".wrapper").remove();
        await utils.timeout(1);

        expect(instance.destroyed).toBe(true);
        // The colour picker container appended to the body is removed.
        expect(document.querySelectorAll(".sp-container").length).toBe(0);
    });
});
