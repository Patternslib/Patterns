import Pattern from "./zoom";
import events from "../../core/events";
import utils from "../../core/utils";

describe("pat-zoom", function () {
    afterEach(function () {
        document.body.innerHTML = "";
    });

    describe("init", function () {
        it("Create default range input", async function () {
            document.body.innerHTML = `<div class="pat-zoom"></div>`;
            const el = document.querySelector(".pat-zoom");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(el["pattern-zoom"]).toBe(instance);
            const range = el.previousElementSibling;
            expect(range).toBe(instance.slider);
            expect(range.type).toBe("range");
            expect(range.step).toBe("any");
            expect(range.min).toBe("0");
            expect(range.max).toBe("2");
            expect(range.value).toBe("1");
        });

        it("Tweak ranges via options", async function () {
            document.body.innerHTML = `<div class="pat-zoom"></div>`;
            const el = document.querySelector(".pat-zoom");
            const instance = new Pattern(el, { min: 0.5, max: 5 });
            await events.await_pattern_init(instance);

            const range = el.previousElementSibling;
            expect(range.min).toBe("0.5");
            expect(range.max).toBe("5");
            expect(range.value).toBe("1");
        });

        it("Tweak ranges via data attributes", async function () {
            document.body.innerHTML = `
                <div class="pat-zoom" data-pat-zoom="min: 1; max: 3"></div>
            `;
            const el = document.querySelector(".pat-zoom");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const range = el.previousElementSibling;
            expect(range.min).toBe("1");
            expect(range.max).toBe("3");
        });
    });

    describe("Integration tests", function () {
        it("Zoom in on change and input events", async function () {
            document.body.innerHTML = `<div class="pat-zoom"></div>`;
            const el = document.querySelector(".pat-zoom");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const range = el.previousElementSibling;
            range.value = "1.5";
            range.dispatchEvent(new Event("change"));
            expect(el.style.zoom).toBe("1.5");

            range.value = "1.75";
            range.dispatchEvent(new Event("input"));
            expect(el.style.zoom).toBe("1.75");
        });

        it("Does not zoom anymore after destroy", async function () {
            document.body.innerHTML = `<div class="wrapper"><div class="pat-zoom"></div></div>`;
            const el = document.querySelector(".pat-zoom");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const range = instance.slider;
            el.remove();
            await utils.timeout(1); // wait for the automatic destroy.

            expect(instance.destroyed).toBe(true);
            expect(el["pattern-zoom"]).toBeUndefined();

            range.value = "1.5";
            range.dispatchEvent(new Event("input"));
            expect(el.style.zoom).not.toBe("1.5");
        });
    });
});
