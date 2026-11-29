import Pattern from "./subform";
import events from "../../core/events";
import inject from "../inject/inject";
import registry from "../../core/registry";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

const enter_event = (type = "keydown") => {
    return new KeyboardEvent(type, {
        bubbles: true,
        cancelable: true,
        keyCode: 13,
        key: "Enter",
    });
};

describe("pat-subform", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    describe("1 - Triggering of the pattern", function () {
        it("1.1 - happens when a fieldset has the pat-subform class", async function () {
            document.body.innerHTML = `
                <form onsubmit="return false;">
                  <fieldset class="pat-subform">
                    <input type="text" name="q" placeholder="Search query"/>
                  </fieldset>
                </form>
            `;
            const spy_init = jest.spyOn(Pattern.prototype, "init");
            registry.scan(document.body);
            await utils.timeout(1);
            expect(spy_init).toHaveBeenCalled();
        });
    });

    describe("2 - Entering a return", function () {
        it("2.1 - does nothing if the pat-autosubmit class is missing", async function () {
            document.body.innerHTML = `
                <form onsubmit="return false;">
                  <fieldset class="pat-subform">
                    <input type="text" name="q" placeholder="Search query"/>
                  </fieldset>
                </form>
            `;
            const spy_keyboard_handler = jest.spyOn(Pattern.prototype, "keyboard_handler");
            const spy_submit = jest.spyOn(Pattern.prototype, "submit");

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            document.querySelector("[name=q]").dispatchEvent(enter_event());

            expect(spy_keyboard_handler).toHaveBeenCalled();
            expect(spy_submit).not.toHaveBeenCalled();
        });

        it("2.2 - submits the subform when the pat-autosubmit class is present", async function () {
            document.body.innerHTML = `
                <form onsubmit="return false;">
                  <fieldset class="pat-subform pat-autosubmit">
                    <input type="text" name="q" placeholder="Search query"/>
                  </fieldset>
                </form>
            `;
            const spy_keyboard_handler = jest.spyOn(Pattern.prototype, "keyboard_handler");
            const spy_submit = jest.spyOn(Pattern.prototype, "submit");
            const spy_scoped_submit = jest
                .spyOn(Pattern.prototype, "scopedSubmit")
                .mockImplementation(() => {});

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            document.querySelector("[name=q]").dispatchEvent(enter_event());

            expect(spy_keyboard_handler).toHaveBeenCalled();
            expect(spy_submit).toHaveBeenCalledTimes(1);
            expect(spy_scoped_submit).toHaveBeenCalledTimes(1);
        });

        it("2.3 - does not submit the parent form when the pat-autosubmit class is present on both", async function () {
            document.body.innerHTML = `
                <form class="pat-autosubmit" onsubmit="return false;">
                  <fieldset class="pat-subform pat-autosubmit">
                    <input type="text" name="q" placeholder="Search query"/>
                  </fieldset>
                  <button type="submit" name="submit">Submit</button>
                </form>
            `;
            const spy_keyboard_handler = jest.spyOn(Pattern.prototype, "keyboard_handler");
            const spy_submit = jest.spyOn(Pattern.prototype, "submit");
            jest.spyOn(Pattern.prototype, "scopedSubmit").mockImplementation(() => {});

            const form = document.querySelector("form");
            const form_submit_handler = jest.fn();
            form.addEventListener("submit", form_submit_handler);

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            document.querySelector("[name=q]").dispatchEvent(enter_event());

            expect(spy_keyboard_handler).toHaveBeenCalled();
            expect(spy_submit).toHaveBeenCalled();
            expect(form_submit_handler).not.toHaveBeenCalled();
        });

        it("2.4 - submits the subform only once per return key press", async function () {
            document.body.innerHTML = `
                <form onsubmit="return false;">
                  <fieldset class="pat-subform pat-autosubmit">
                    <input type="text" name="q" placeholder="Search query"/>
                  </fieldset>
                </form>
            `;
            const spy_submit = jest.spyOn(Pattern.prototype, "submit");
            jest.spyOn(Pattern.prototype, "scopedSubmit").mockImplementation(() => {});

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            const input = document.querySelector("[name=q]");
            input.dispatchEvent(enter_event("keydown"));
            input.dispatchEvent(enter_event("keypress"));
            input.dispatchEvent(enter_event("keyup"));

            expect(spy_submit).toHaveBeenCalledTimes(1);
        });

        it("2.5 - prevents the implicit submission of the surrounding form", async function () {
            document.body.innerHTML = `
                <form onsubmit="return false;">
                  <fieldset class="pat-subform pat-autosubmit">
                    <input type="text" name="q"/>
                  </fieldset>
                  <fieldset class="pat-subform">
                    <input type="text" name="r"/>
                  </fieldset>
                </form>
            `;
            jest.spyOn(Pattern.prototype, "scopedSubmit").mockImplementation(() => {});

            for (const el of document.querySelectorAll(".pat-subform")) {
                await events.await_pattern_init(new Pattern(el));
            }

            const autosubmit_event = enter_event();
            document.querySelector("[name=q]").dispatchEvent(autosubmit_event);
            expect(autosubmit_event.defaultPrevented).toBe(true);

            // Subforms without pat-autosubmit keep the browser's behavior.
            const plain_event = enter_event();
            document.querySelector("[name=r]").dispatchEvent(plain_event);
            expect(plain_event.defaultPrevented).toBe(false);
        });
    });

    describe("3 - Submitting", function () {
        it("3.1 - submits only the subform's inputs", async function () {
            document.body.innerHTML = `
                <form>
                  <input name="outer" value="1"/>
                  <fieldset class="pat-subform">
                    <input name="inner" value="2"/>
                  </fieldset>
                </form>
            `;
            const form = document.querySelector("form");
            let names = null;
            jest.spyOn(form, "submit").mockImplementation(() => {
                names = [...form.querySelectorAll("input")].map((it) => it.name);
            });

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            const form_submit_handler = jest.fn();
            form.addEventListener("submit", form_submit_handler);

            pattern_el.dispatchEvent(events.submit_event());

            // The outer input is made unsuccessful while submitting.
            expect(names).toEqual(["", "inner"]);
            // The names are restored afterwards.
            expect(form.querySelector("input").name).toBe("outer");
            // The submit event does not bubble up to the form.
            expect(form_submit_handler).not.toHaveBeenCalled();
        });

        it("3.2 - submits to an injection on a .pat-inject subform", async function () {
            document.body.innerHTML = `
                <form>
                  <fieldset class="pat-subform pat-inject">
                    <input name="inner" value="2"/>
                  </fieldset>
                </form>
            `;
            const spy_submit_subform = jest
                .spyOn(inject, "submitSubform")
                .mockImplementation(() => {});

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            pattern_el.dispatchEvent(events.submit_event());

            expect(spy_submit_subform).toHaveBeenCalledTimes(1);
            expect(spy_submit_subform.mock.calls[0][0][0]).toBe(pattern_el);
        });

        it("3.3 - uses the formaction of a clicked submit button", async function () {
            document.body.innerHTML = `
                <form action="form.html">
                  <fieldset class="pat-subform">
                    <input name="inner" value="2"/>
                    <button type="submit" formaction="subform.html">
                      <span class="icon">submit</span>
                    </button>
                  </fieldset>
                </form>
            `;
            const form = document.querySelector("form");
            const spy_form_submit = jest
                .spyOn(form, "submit")
                .mockImplementation(() => {});

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            // Click on a child element of the button.
            document.querySelector(".icon").click();

            expect(form.getAttribute("action")).toBe("subform.html");
            expect(spy_form_submit).toHaveBeenCalledTimes(1);
        });

        it("3.4 - clicks a formaction button on submit", async function () {
            document.body.innerHTML = `
                <form action="form.html">
                  <fieldset class="pat-subform">
                    <input name="inner" value="2"/>
                    <button type="submit" formaction="subform.html">submit</button>
                  </fieldset>
                </form>
            `;
            const form = document.querySelector("form");
            const spy_form_submit = jest
                .spyOn(form, "submit")
                .mockImplementation(() => {});

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            pattern_el.dispatchEvent(events.submit_event());

            expect(form.getAttribute("action")).toBe("subform.html");
            expect(spy_form_submit).toHaveBeenCalledTimes(1);
        });
    });

    describe("4 - Destroy", function () {
        it("4.1 - removes the event listeners", async function () {
            document.body.innerHTML = `
                <form onsubmit="return false;">
                  <fieldset class="pat-subform pat-autosubmit">
                    <input type="text" name="q"/>
                    <button type="submit">submit</button>
                  </fieldset>
                </form>
            `;
            const spy_keyboard_handler = jest.spyOn(Pattern.prototype, "keyboard_handler");
            const spy_submit = jest.spyOn(Pattern.prototype, "submit");
            const spy_submit_clicked = jest.spyOn(Pattern.prototype, "submitClicked");
            jest.spyOn(Pattern.prototype, "scopedSubmit").mockImplementation(() => {});

            const form = document.querySelector("form");
            const form_submit_handler = jest.fn((e) => e.preventDefault());
            form.addEventListener("submit", form_submit_handler);

            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            instance.destroy();
            expect(pattern_el["pattern-subform"]).toBeUndefined();

            document.querySelector("[name=q]").dispatchEvent(enter_event());
            pattern_el.dispatchEvent(events.submit_event());
            document.querySelector("button").click();

            expect(spy_keyboard_handler).not.toHaveBeenCalled();
            expect(spy_submit).not.toHaveBeenCalled();
            expect(spy_submit_clicked).not.toHaveBeenCalled();
            // Without the subform, the submit events reach the form.
            expect(form_submit_handler).toHaveBeenCalled();
        });

        it("4.2 - is destroyed when the element is removed from the DOM", async function () {
            document.body.innerHTML = `
                <form>
                  <fieldset class="pat-subform"></fieldset>
                </form>
            `;
            const pattern_el = document.querySelector(".pat-subform");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            pattern_el.remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);
        });
    });
});

