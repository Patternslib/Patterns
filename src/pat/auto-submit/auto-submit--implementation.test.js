import $ from "jquery";
import Pattern from "./auto-submit--implementation";
import events from "../../core/events";
import registry from "../../core/registry";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-autosubmit", function () {
    afterEach(function () {
        document.body.innerHTML = "";
    });

    describe("1 - Triggering of the pattern", function () {
        it("1.1 - happens when a form has the pat-autosubmit class", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit">
                <fieldset>
                  <input type="text" name="q" placeholder="Search query"/>
                  <label><input type="checkbox" name="local"/> Only search in this section</label>
                </fieldset>
              </form>
            `;
            const spy_init = jest.spyOn(Pattern.prototype, "init");
            registry.scan(document.body);
            await utils.timeout(1);
            expect(spy_init).toHaveBeenCalled();
        });

        it("1.2 - when a grouping of inputs has the pat-autosubmit class", async function () {
            document.body.innerHTML = `
              <form>
                <fieldset class="pat-autosubmit">
                  <input type="text" name="q" placeholder="Search query"/>
                  <label><input type="checkbox" name="local"/> Only search in this section</label>
                </fieldset>
              </form>
            `;
            const spy_init = jest.spyOn(Pattern.prototype, "init");
            registry.scan(document.body);
            await utils.timeout(1);
            expect(spy_init).toHaveBeenCalled();
        });

        it("1.3 - when a single input has the pat-autosubmit class", async function () {
            document.body.innerHTML = `
              <form>
                <input
                    class="pat-autosubmit"
                    type="text"
                    name="q"
                    placeholder="Search query"
                />
              </form>
            `;
            const spy_init = jest.spyOn(Pattern.prototype, "init");
            registry.scan(document.body);
            await utils.timeout(1);
            expect(spy_init).toHaveBeenCalled();
        });

        it("1.4 - calls refreshListeners when pat-clone adds an element", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit">
              </form>
            `;
            const el = document.querySelector(".pat-autosubmit");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            const spy = jest.spyOn(instance, "refreshListeners");
            $(el).trigger("pat-update", { pattern: "clone" });
            expect(spy).toHaveBeenCalled();
        });
    });

    describe("2 - Trigger a submit", function () {
        it("2.1 - when a change on a single input happens", async function () {
            document.body.innerHTML = `
              <form>
                <input
                    class="pat-autosubmit"
                    type="text"
                    name="q"
                    data-pat-autosubmit="delay: 0"
                />
              </form>
            `;
            const input = document.querySelector(".pat-autosubmit");
            const instance = new Pattern(input);
            await events.await_pattern_init(instance);
            let submit_form_dispatched = false;
            document.querySelector("form").addEventListener("submit", () => {
                submit_form_dispatched = true;
            });
            input.dispatchEvent(events.input_event());
            await utils.timeout(1);
            expect(submit_form_dispatched).toBe(true);
        });

        it("2.2 - when pat-clone'd input is changed", async function () {
            const pattern_clone = (await import("../clone/clone--implementation")).default;
            document.body.innerHTML = `
              <form class="pat-autosubmit pat-clone"
                    data-pat-autosubmit="delay: 0"
                    data-pat-clone="template: #template">
                  <button type="button" class="add-clone">clone</button>
              </form>
              <template id="template">
                  <input name="test-input"></div>
              </template>
            `;
            const el = document.querySelector(".pat-autosubmit");
            const el_clone = document.querySelector(".pat-clone");
            const button_clone = document.querySelector(".add-clone");

            let submit_dispatched = false;
            el.addEventListener("submit", () => {
                submit_dispatched = true;
            });

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            new pattern_clone(el_clone);
            await utils.timeout(1);

            button_clone.click();

            document.querySelector("form input").dispatchEvent(events.input_event());

            await utils.timeout(1);
            expect(submit_dispatched).toBe(true);
        });

        it("2.3 - when pat-clone removes an element", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit">
              </form>
            `;
            const el = document.querySelector(".pat-autosubmit");

            let submit_dispatched = false;
            el.addEventListener("submit", () => {
                submit_dispatched = true;
            });

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            $(el).trigger("pat-update", { pattern: "clone", action: "removed" });

            expect(submit_dispatched).toBe(true);
        });

        it("2.4 - when pat-sortable changes the sorting", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit">
              </form>
            `;
            const el = document.querySelector(".pat-autosubmit");

            let submit_dispatched = false;
            el.addEventListener("submit", () => {
                submit_dispatched = true;
            });

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            $(el).trigger("pat-update", { pattern: "sortable" });

            expect(submit_dispatched).toBe(true);
        });

        it("2.5 - when a change on a single input happens with delay option", async function () {
            document.body.innerHTML = `
              <form>
                <input
                    class="pat-autosubmit"
                    type="text"
                    name="q"
                    data-pat-autosubmit="delay: 20"
                />
              </form>
            `;
            const input = document.querySelector(".pat-autosubmit");
            const instance = new Pattern(input);
            await events.await_pattern_init(instance);
            let submit_form_dispatched = false;
            document.querySelector("form").addEventListener("submit", () => {
                submit_form_dispatched = true;
            });
            input.dispatchEvent(events.input_event());
            await utils.timeout(1);
            expect(submit_form_dispatched).toBe(false);
            await utils.timeout(9);
            expect(submit_form_dispatched).toBe(false);
            await utils.timeout(10);
            expect(submit_form_dispatched).toBe(true);
        });

        it("2.6 - when pat-autosubmit is defined not on a form element", async function () {
            document.body.innerHTML = `
              <form>
                <div
                    class="pat-autosubmit"
                    data-pat-autosubmit="delay: 0"
                >
                    <input name="q">
                </div>
              </form>
            `;
            const input = document.querySelector("input");
            const autosubmit = document.querySelector(".pat-autosubmit");
            const instance = new Pattern(autosubmit);
            await events.await_pattern_init(instance);

            let submit_form_dispatched = false;
            document.querySelector("form").addEventListener("submit", () => {
                submit_form_dispatched = true;
            });

            input.dispatchEvent(events.input_event());
            await utils.timeout(1);
            expect(submit_form_dispatched).toBe(true);
        });

        it("2.7 - directly on a pat-subform", async function () {
            document.body.innerHTML = `
              <form>
                <div class="pat-subform">
                    <input
                        class="pat-autosubmit"
                        data-pat-autosubmit="delay: 0"
                        name="q">
                </div>
              </form>
            `;
            const input = document.querySelector("input");
            const subform = document.querySelector(".pat-subform");
            const autosubmit = document.querySelector(".pat-autosubmit");
            const instance = new Pattern(autosubmit);
            await events.await_pattern_init(instance);

            // The submit event should be invoked on the subform.
            let submit_subform_dispatched = false;
            subform.addEventListener("submit", () => {
                submit_subform_dispatched = true;
            });

            // The submit event should also bubble up to the form.
            let submit_form_dispatched = false;
            document.querySelector("form").addEventListener("submit", () => {
                submit_form_dispatched = true;
            });

            input.dispatchEvent(events.input_event());
            await utils.timeout(1);
            expect(submit_subform_dispatched).toBe(true);
            expect(submit_form_dispatched).toBe(true);
        });
    });

    describe("3 - Parsing of the delay option", function () {
        const parse_delay = async (value) => {
            const el = document.createElement("input");
            el.setAttribute("data-pat-autosubmit", value);
            document.body.append(el);
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            return instance.options.delay;
        };

        it("3.1 - can be done in shorthand notation", async function () {
            expect(await parse_delay("500ms")).toBe(500);
            expect(await parse_delay("500")).toBe(500);
            expect(await parse_delay("defocus")).toBe("defocus");
        });

        it("3.2 - can be done in longhand notation", async function () {
            expect(await parse_delay("delay: 500ms")).toBe(500);
            expect(await parse_delay("delay: 500")).toBe(500);
            expect(await parse_delay("delay: defocus")).toBe("defocus");
        });
    });

    describe("4 - The .pat-auto-submit trigger", function () {
        it("4.1 - triggers a submit", async function () {
            document.body.innerHTML = `
              <form>
                <div
                    class="pat-auto-submit"
                    data-pat-autosubmit="delay: 0"
                >
                    <input name="q">
                </div>
              </form>
            `;
            const input = document.querySelector("input");
            const pattern_el = document.querySelector(".pat-auto-submit");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            let submit_form_dispatched = false;
            document.querySelector("form").addEventListener("submit", () => {
                submit_form_dispatched = true;
            });

            input.dispatchEvent(events.input_event());
            await utils.timeout(1);
            expect(submit_form_dispatched).toBe(true);
        });
    });

    describe("5 - Nesting", function () {
        it("5.1 - submits a subform only once with nested auto-submit elements", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit" data-pat-autosubmit="delay: 0">
                <fieldset class="pat-autosubmit" data-pat-autosubmit="delay: 0">
                  <div class="pat-subform">
                    <input name="q">
                  </div>
                </fieldset>
              </form>
            `;
            const form = document.querySelector("form");
            const fieldset = document.querySelector("fieldset");
            const subform = document.querySelector(".pat-subform");
            const input = document.querySelector("input");

            const instance_form = new Pattern(form);
            await events.await_pattern_init(instance_form);
            const instance_fieldset = new Pattern(fieldset);
            await events.await_pattern_init(instance_fieldset);

            let submit_count = 0;
            subform.addEventListener("submit", () => {
                submit_count++;
            });

            // Both auto-submit instances listen on the subform. Only one of
            // them may submit it.
            input.dispatchEvent(events.generic_event("input-change-delayed"));
            expect(submit_count).toBe(1);
        });
    });

    describe("6 - Destroy", function () {
        it("6.1 - does not submit after being destroyed", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit" data-pat-autosubmit="delay: 0">
                <div class="pat-subform">
                    <input name="q">
                </div>
                <input name="r">
              </form>
            `;
            const form = document.querySelector("form");
            const subform = document.querySelector(".pat-subform");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            let submit_dispatched = false;
            form.addEventListener("submit", () => {
                submit_dispatched = true;
            });

            instance.destroy();
            expect(form["pattern-autosubmit"]).toBeUndefined();

            form.querySelector("[name=q]").dispatchEvent(events.input_event());
            form.querySelector("[name=r]").dispatchEvent(events.input_event());
            $(form).trigger("pat-update", { pattern: "sortable" });
            await utils.timeout(1);
            expect(submit_dispatched).toBe(false);

            // Also the listeners on the subform are removed.
            subform.dispatchEvent(events.generic_event("input-change-delayed"));
            expect(submit_dispatched).toBe(false);
        });

        it("6.2 - cancels a pending delayed submit when being destroyed", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit" data-pat-autosubmit="delay: 10">
                <input name="q">
              </form>
            `;
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            let submit_dispatched = false;
            form.addEventListener("submit", () => {
                submit_dispatched = true;
            });

            form.querySelector("input").dispatchEvent(events.input_event());
            instance.destroy();
            await utils.timeout(20);
            expect(submit_dispatched).toBe(false);
        });

        it("6.3 - is destroyed when the element is removed from the DOM", async function () {
            document.body.innerHTML = `
              <form class="pat-autosubmit">
                <input name="q">
              </form>
            `;
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            form.remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);
        });
    });
});
