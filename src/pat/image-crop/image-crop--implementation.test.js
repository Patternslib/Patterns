import Pattern from "./image-crop--implementation";
import events from "../../core/events";
import utils from "../../core/utils";
import $ from "jquery";
import { jest } from "@jest/globals";

const set_complete = (img) => {
    // jsdom does not load images. Mark them as loaded.
    Object.defineProperty(img, "complete", { value: true });
};

describe("pat-image-crop", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    describe("setup", function () {
        it("Option parsing", function () {
            const instance = new Pattern(document.createElement("img"));
            const opts = instance._parseOpt(" 20  300     10  15 ");

            expect(opts.length).toBe(4);
            expect(opts).toEqual([20, 300, 10, 15]);
        });

        it("Input setup - input already exists", function () {
            document.body.innerHTML = '<form><input type="text" name="x1" /></form>';

            const instance = new Pattern(document.createElement("img"));
            const form = $("form");
            instance._setupInput(form, "", "x1");

            const input = form.find("input");
            expect(input.length).toBe(1);
        });

        it("Input setup - input doesn't exist", function () {
            document.body.innerHTML = '<form><input type="text" name="x1" /></form>';

            const instance = new Pattern(document.createElement("img"));
            const form = $("form");
            instance._setupInput(form, "p_", "x1");

            const input = form.find('input[name="p_x1"]');
            expect(input.length).toBe(1);
        });

        it("Sets up the inputs in the closest form on initialization.", async function () {
            document.body.innerHTML = `
                <form>
                    <input type="hidden" name="p_x1" />
                    <img class="pat-image-crop" src="pool.jpg"
                         data-pat-image-crop="input-prefix: p_" />
                </form>
            `;
            const el = document.querySelector(".pat-image-crop");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(el["pattern-image-crop"]).toBe(instance);
            const form = document.querySelector("form");
            for (const name of ["x1", "y1", "x2", "y2", "w", "h"]) {
                expect(form.querySelectorAll(`input[name=p_${name}]`).length).toBe(1);
                expect(instance.inputs[name][0]).toBe(
                    form.querySelector(`input[name=p_${name}]`),
                );
            }
        });

        it("Uses the configured preview size.", async function () {
            document.body.innerHTML = `
                <form>
                    <img class="pat-image-crop" src="pool.jpg"
                         data-pat-image-crop="preview-id: #preview; preview-width: 100; preview-height: 50" />
                </form>
                <div><div id="preview"></div></div>
            `;
            const el = document.querySelector(".pat-image-crop");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(instance.preview.element[0]).toBe(document.querySelector("#preview"));
            expect(instance.preview.width).toBe(100);
            expect(instance.preview.height).toBe(50);
        });

        it("Initializes Jcrop after the image has been loaded.", async function () {
            document.body.innerHTML = `
                <form>
                    <img class="pat-image-crop" src="pool.jpg" />
                </form>
            `;
            const el = document.querySelector(".pat-image-crop");
            set_complete(el);
            const spy_on_select = jest.spyOn(Pattern.prototype, "onSelect");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(instance.api).toBeTruthy();
            expect(document.querySelector(".jcrop-holder")).toBeTruthy();
            expect(spy_on_select).toHaveBeenCalled();
        });
    });

    describe("Position Update", function () {
        const c = {
            w: 200,
            h: 300,
            x: 100,
            y: 300,
            x2: 300,
            y2: 600,
        };

        let instance;

        beforeEach(function () {
            instance = new Pattern(document.createElement("img"));
            instance.preview = {
                width: 50,
                height: 50,
                element: $("<div>"),
            };
            instance.api = {
                getBounds: function () {
                    return [500, 600];
                },
            };
            instance.inputs = {
                x1: $('<input type="hidden" name="p_x1" />'),
                x2: $('<input type="hidden" name="p_x2" />'),
                y1: $('<input type="hidden" name="p_y1" />'),
                y2: $('<input type="hidden" name="p_y2" />'),
                w: $('<input type="hidden" name="p_w" />'),
                h: $('<input type="hidden" name="p_h" />'),
            };
        });

        it("Update preview", function () {
            instance.updatePreview(c);

            expect(instance.preview.element.width()).toBe(125);
            expect(instance.preview.element.height()).toBe(100);
            expect(instance.preview.element.css("marginLeft")).toBe("-25px");
            expect(instance.preview.element.css("marginTop")).toBe("-50px");
        });

        it("Update inputs", function () {
            instance.updateInputs(c);

            expect(instance.inputs.x1.val()).toBe("100");
            expect(instance.inputs.x2.val()).toBe("300");
            expect(instance.inputs.y1.val()).toBe("300");
            expect(instance.inputs.y2.val()).toBe("600");
            expect(instance.inputs.w.val()).toBe("200");
            expect(instance.inputs.h.val()).toBe("300");
        });

        it("Update from user interaction", function () {
            const spy_updatePreview = jest.spyOn(instance, "updatePreview");
            const spy_updateInputs = jest.spyOn(instance, "updateInputs");

            instance.onSelect(c);

            expect(spy_updatePreview).toHaveBeenCalledWith(c);
            expect(spy_updateInputs).toHaveBeenCalledWith(c);
        });
    });

    describe("destroy", function () {
        it("Destroys the Jcrop instance.", async function () {
            document.body.innerHTML = `
                <form>
                    <div class="wrapper">
                        <img class="pat-image-crop" src="pool.jpg" />
                    </div>
                </form>
            `;
            const el = document.querySelector(".pat-image-crop");
            set_complete(el);
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const api = instance.api;
            const spy_api_destroy = jest.spyOn(api, "destroy");

            document.querySelector(".wrapper").remove();
            await utils.timeout(1); // wait for the automatic destroy.

            expect(instance.destroyed).toBe(true);
            expect(el["pattern-image-crop"]).toBeUndefined();
            expect(spy_api_destroy).toHaveBeenCalledTimes(1);
            expect(instance.api).toBe(null);
        });

        it("Does not set up Jcrop when destroyed before the image is loaded.", async function () {
            document.body.innerHTML = `
                <form>
                    <img class="pat-image-crop" src="pool.jpg" />
                </form>
            `;
            const el = document.querySelector(".pat-image-crop");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            expect(instance.api).toBe(null);

            instance.destroy();

            set_complete(el);
            el.dispatchEvent(new Event("load"));

            expect(instance.api).toBe(null);
            expect(document.querySelector(".jcrop-holder")).toBe(null);
        });
    });
});
