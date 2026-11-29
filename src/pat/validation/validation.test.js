import Pattern, { parser } from "./validation";
import events, { event_listener_map } from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-validation", function () {
    let orig_delay;

    beforeEach(function () {
        document.body.innerHTML = "";
        // Change default value for pat-tooltip trigger
        orig_delay = parser.parameters.delay.value;
        parser.parameters.delay.value = 0;
    });

    afterEach(function () {
        document.body.innerHTML = "";
        parser.parameters.delay.value = orig_delay;
    });

    describe("1 - general tests", function () {
        it("1.1 - validates with no constraints", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.2 - adds an error when validation fails", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("1.3 - removes the error when the field becomes valid.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);

            inp.value = "abc";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.4 - multiple error messages on multiple errors.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name1" required>
                <input type="text" name="name2" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp1 = el.querySelector("[name=name1]");
            const inp2 = el.querySelector("[name=name2]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp1.value = "";
            inp1.dispatchEvent(events.change_event());
            inp2.value = "";
            inp2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(2);
        });

        it("1.5 - removes one error message but keeps the other", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name1" required>
                <input type="text" name="name2" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp1 = el.querySelector("[name=name1]");
            const inp2 = el.querySelector("[name=name2]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp1.value = "";
            inp1.dispatchEvent(events.change_event());
            inp2.value = "";
            inp2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);

            inp2.value = "abc";
            inp2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            inp1.value = "abc";
            inp1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.6 - can use a globally configured error message and overwrite on a per field basis.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                data-pat-validation="message-required: need this 1">
                <input type="text" name="name1" required>
                <input type="text" name="name2" required data-pat-validation="message-required: need this 2">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp1 = el.querySelector("[name=name1]");
            const inp2 = el.querySelector("[name=name2]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp1.value = "";
            inp1.dispatchEvent(events.change_event());
            inp2.value = "";
            inp2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe("need this 1");
            expect(el.querySelectorAll("em.warning")[1].textContent).toBe("need this 2");
        });

        it("1.7 - doesn't validate disabled elements", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="input" disabled required>
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=input]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.8 - can disable certain form elements when validation fails", async function () {
            // Tests the disable-selector argument
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="
                        disable-selector:#form-buttons-create;
                        message-number: This value must be an integer.
                    ">
                <input type="number" name="input">
                <button id="form-buttons-create" type="submit">Submit</button>
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=input]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = 4.5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "This value must be an integer.",
            );
            expect(el.querySelector("#form-buttons-create").disabled).toBe(true);

            inp.value = 5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
            expect(el.querySelector("#form-buttons-create").disabled).toBe(false);
        });

        it("1.9 - can define a custom error message template by subclassing.", async function () {
            class CustomValidation extends Pattern {
                error_template(message) {
                    return `<div class="validation-error">${message}</div>`;
                }
            }

            document.body.innerHTML = `
              <form class="pat-validation"
                data-pat-validation="message-required: need this;">
                <input type="text" name="name" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new CustomValidation(el);
            await events.await_pattern_init(instance);

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("div.validation-error").length).toBe(1);
            expect(el.querySelectorAll("div.validation-error")[0].textContent).toBe(
                "need this",
            );
        });

        it("1.10 - Adds a novalidate attribute to not show the browsers validation bubbles.", async function () {
            // See: https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation#a_more_detailed_example
            // The ``novalidate`` attribute does not deactivate the validation API
            // but prevents the browser from showing validation messages by itself.
            document.body.innerHTML = `
              <form class="pat-validation">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            expect(el.hasAttribute("novalidate")).toBe(true);
        });

        it("1.11 - Prevents submit when invalid.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="ok" required />
                <button>submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("1.12 - Allows submit with ``formnovalidate``.", async function () {
            // Buttons with ``formnovalidate`` should prevent validation.

            document.body.innerHTML = `
              <form class="pat-validation" onsubmit="return false;">
                <input name="ok" required />
                <button formnovalidate>submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.13 - Prevents other event handlers when invalid.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="ok" required />
                <button>submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            let submit_called = false;
            let click_called = false;

            // Note: the handlers must be registered after Pattern initialization.
            // Otherwise the pattern will not be able to prevent the event.
            // In case of other patterns, the validation pattern will be reordered
            // first and submit prevention does work.
            el.addEventListener("submit", () => (submit_called = true));
            el.addEventListener("click", () => (click_called = true));

            el.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(submit_called).toBe(false);
            expect(click_called).toBe(true);
        });

        it("1.14 - Prevents pat-inject form submission when invalid.", async function () {
            const pat_inject = (await import("../inject/inject")).default;
            const registry = (await import("../../core/registry")).default;

            document.body.innerHTML = `
              <form action="." class="pat-inject pat-validation">
                <input name="ok" required />
                <button>submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");

            const spy_inject_submit = jest.spyOn(pat_inject, "onTrigger");

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            el.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(spy_inject_submit).not.toHaveBeenCalled();
        });

        it("1.15 - Prevents pat-modal closing with a pat-inject when invalid.", async function () {
            await import("../close-panel/close-panel");
            const pat_inject = (await import("../inject/inject")).default;
            const pat_modal = (await import("../modal/modal--implementation")).default;
            const registry = (await import("../../core/registry")).default;

            document.body.innerHTML = `
              <div class="pat-modal">
                <form action="." class="pat-inject pat-validation">
                  <input name="ok" required />
                  <button class="close-panel">submit</button>
                </form>
              </div>
            `;
            const el = document.querySelector("form");

            const spy_inject_submit = jest.spyOn(pat_inject, "onTrigger");
            const spy_close_modal = jest.spyOn(pat_modal.prototype, "close");

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            el.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(spy_inject_submit).not.toHaveBeenCalled();
            expect(spy_close_modal).not.toHaveBeenCalled();
        });

        it("1.16 - Prevents pat-modal closing when invalid.", async function () {
            await import("../close-panel/close-panel");
            const pat_modal = (await import("../modal/modal--implementation")).default;
            const registry = (await import("../../core/registry")).default;

            document.body.innerHTML = `
              <div class="pat-modal">
                <form action="." class="pat-validation">
                  <input name="ok" required />
                  <button class="close-panel">submit</button>
                </form>
              </div>
            `;
            const el = document.querySelector("form");

            const spy_close_modal = jest.spyOn(pat_modal.prototype, "close");

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.
            await utils.timeout(1); // wait another tick

            el.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(spy_close_modal).not.toHaveBeenCalled();
        });

        it("1.17 - Prevents pat-modal closing when invalid with custom validation rule.", async function () {
            await import("../close-panel/close-panel");
            const pat_modal = (await import("../modal/modal--implementation")).default;
            const registry = (await import("../../core/registry")).default;

            const spy_close_modal = jest.spyOn(pat_modal.prototype, "close");

            document.body.innerHTML = `
              <div class="pat-modal">
                <form action="." class="pat-validation">
                  <input name="ok" />
                  <input name="nok" data-pat-validation="equality: ok" />
                  <button class="close-panel submit">submit</button>
                  <button class="close-panel cancel" type="button">cancel</button>
                </form>
              </div>
            `;
            const el = document.querySelector("form");
            const inp_ok = document.querySelector("input[name=ok]");
            inp_ok.value = "foo";

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.
            await utils.timeout(1); // wait another tick

            el.querySelector("button.submit").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(spy_close_modal).not.toHaveBeenCalled();

            // A non-submit close-panel button does not check for validity.
            el.querySelector("button.cancel").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).toHaveBeenCalled();
        });

        it("1.18 - validates all inputs after submit", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="i1" required>
                <input name="i2" required>
                <button>submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            document.querySelector("button").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(2);
        });

        it("1.19 - validates all inputs after one failed check and disabled button", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="i1" required>
                <input name="i2" required>
                <button name="b1">submit</button> <!-- button will be disabled -->
                <button name="b2" formnovalidate>more submit</button> <!-- button will NOT be disabled -->
                <button name="b3">even more submit</button> <!-- button will be disabled -->
              </form>
            `;
            const el = document.querySelector(".pat-validation");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            document.querySelector("[name=i1]").dispatchEvent(events.focusout_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(2);
            expect(el.querySelector("[name=b1]").disabled).toBe(true);
            expect(el.querySelector("[name=b2]").disabled).toBe(false);
            expect(el.querySelector("[name=b3]").disabled).toBe(true);
        });

        it("1.20 - does not validate all inputs after one failed check and no disabled button", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="i1" required>
                <input name="i2" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            document.querySelector("[name=i1]").dispatchEvent(events.focusout_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("1.21 - Emits an update event when the validation state changes", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                    <input name="name" required>
                </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            let event;
            el.addEventListener("pat-update", (e) => {
                event = e;
            });

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(event.detail.pattern).toBe("validation");
            expect(event.detail.dom).toBe(el);
            expect(event.detail.action).toBe("invalid");

            inp.value = "okay";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(event.detail.pattern).toBe("validation");
            expect(event.detail.dom).toBe(el);
            expect(event.detail.action).toBe("valid");
        });

        it("1.22 - Supports validation of inputs outside forms.", async function () {
            document.body.innerHTML = `
                <input name="outside" form="form" required/>
                <form class="pat-validation" id="form">
                </form>
                <button form="form">submit</button>
            `;
            const form = document.querySelector(".pat-validation");
            const input = document.querySelector("[name=outside]");
            const button = document.querySelector("button");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            input.value = "";
            input.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(document.querySelectorAll("em.warning").length).toBe(1);
            // Skip, as jsDOM does not support the `:invalid` or `:valid`
            // pseudo selectors on forms.
            //expect(form.matches(":invalid")).toBe(true);
            expect(input.matches(":invalid")).toBe(true);
            expect(button.matches(":disabled")).toBe(true);
        });

        it("1.22.1 - Supports equality checks with inputs outside forms.", async function () {
            document.body.innerHTML = `
                <input name="outside" form="form" value="secret"/>
                <form class="pat-validation" id="form">
                    <input
                        name="inside"
                        value="other"
                        data-pat-validation="equality: outside; message-equality: not equal"
                    />
                </form>
            `;
            const form = document.querySelector(".pat-validation");
            const inside = document.querySelector("[name=inside]");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            inside.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(inside.matches(":invalid")).toBe(true);
            expect(document.querySelector("em.warning").textContent).toBe("not equal");

            inside.value = "secret";
            inside.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(inside.matches(":invalid")).toBe(false);
            expect(document.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.23 - Puts the warning at the end of same-name inputs.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation" id="form">
                   <input name="group" type="radio" required/>
                   <input name="group" type="radio" required/>
                   <input name="group" type="radio" required/>
                </form>
            `;
            const form = document.querySelector(".pat-validation");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            form.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            const warning = form.querySelector("em.warning");
            expect(warning).toBeTruthy();
            expect(warning.matches("input:nth-child(3) + em.warning")).toBe(true);
        });

        it("1.23.1 - Puts the warning after the label of label-wrapped inputs.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation" id="form">
                    <fieldset>
                        <label><input name="group" type="radio" required/> One</label>
                        <label><input name="group" type="radio" required/> Two</label>
                    </fieldset>
                </form>
            `;
            const form = document.querySelector(".pat-validation");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            form.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(1);
            expect(warnings[0].parentElement.tagName).toBe("FIELDSET");
            expect(warnings[0].matches("label:nth-child(2) + em.warning")).toBe(true);
        });

        it("1.24 - Supports dynamic forms.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation" id="form">
                   <input name="input1" required/>
                </form>
            `;
            const form = document.querySelector(".pat-validation");
            const input1 = form.querySelector("[name=input1]");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            form.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(document.querySelectorAll("em.warning").length).toBe(1);

            input1.value = "ok";
            input1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(document.querySelectorAll("em.warning").length).toBe(0);

            const input2 = document.createElement("input");
            input2.name = "input2";
            input2.required = true;
            form.appendChild(input2);

            form.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(document.querySelectorAll("em.warning").length).toBe(1);
            expect(document.querySelector("em.warning").matches("input[name=input2] + em.warning")).toBe(true);
        });

        it("1.24.1 - Passes the triggering event to check_input.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation" id="form">
                   <input name="input1" required/>
                </form>
            `;
            const form = document.querySelector(".pat-validation");
            const input1 = form.querySelector("[name=input1]");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            const spy = jest.spyOn(instance, "check_input");
            const event = events.change_event();
            input1.dispatchEvent(event);
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy).toHaveBeenCalledTimes(1);
            expect(spy.mock.calls[0][0].input).toBe(input1);
            expect(spy.mock.calls[0][0].event).toBe(event);
        });

        it("1.24.2 - Removes the event listeners on destroy.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation" id="form">
                   <input name="input1" required/>
                </form>
            `;
            const form = document.querySelector(".pat-validation");
            const input1 = form.querySelector("[name=input1]");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            instance.destroy();

            const spy = jest.spyOn(instance, "check_input");
            input1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy).not.toHaveBeenCalled();
            expect(document.querySelectorAll("em.warning").length).toBe(0);

            // Submit is not validated anymore.
            const submit_event = events.submit_event();
            form.dispatchEvent(submit_event);
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy).not.toHaveBeenCalled();
            expect(submit_event.defaultPrevented).toBe(false);
            expect(document.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.25 - Can combine multiple custom validation rules.", async function () {
            document.body.innerHTML = `
                <form
                    class="pat-validation"
                    data-pat-validation="
                        message-required: is required;
                        message-equality: not equal;
                        message-min-values: too few;
                    "
                >
                    <fieldset data-pat-validation="min-values: 2">
                        <input id="i1" name="textinput" data-pat-validation="equality: extrainput" required>
                        <input id="i2" name="textinput">
                    </fieldset>
                    <input id="i3" name="extrainput">
                </form>
            `;
            const form = document.querySelector(".pat-validation");
            const input1 = document.querySelector("#i1");
            const input2 = document.querySelector("#i2");
            const input3 = document.querySelector("#i3");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            input1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            // form is invalid due to input1's required attribute
            expect(input1.matches(":invalid")).toBe(true);
            expect(document.querySelectorAll("em.warning").length).toBe(1);
            expect(document.querySelectorAll("em.warning")[0].textContent).toBe(
                "is required"
            );

            input1.value = "ok";
            input1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            // form is invalid due to input1's equality constraint
            expect(input1.matches(":invalid")).toBe(true);
            expect(document.querySelectorAll("em.warning").length).toBe(1);
            expect(document.querySelectorAll("em.warning")[0].textContent).toBe(
                "not equal"
            );

            input3.value = "ok";
            input1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            // form is invalid due to input1's equality constraint
            expect(input1.matches(":invalid")).toBe(true);
            expect(document.querySelectorAll("em.warning").length).toBe(1);
            expect(document.querySelectorAll("em.warning")[0].textContent).toBe(
                "too few"
            );

            input2.value = "ok";
            form.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            // form is now valid.
            expect(input1.matches(":invalid")).toBe(false);
            expect(document.querySelectorAll("em.warning").length).toBe(0);
        });

        it("1.25.1 - Does not overwrite a previous custom validation error.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                    <input
                        name="a"
                        value="x"
                        data-pat-validation="
                            equality: b;
                            message-equality: not equal;
                            not-before: 2000-01-01;
                            max-values: 0;
                            message-max-values: too many;
                        "
                    >
                    <input name="b" value="y">
                </form>
            `;
            const form = document.querySelector(".pat-validation");
            const input_a = form.querySelector("[name=a]");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            input_a.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(input_a.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelector("em.warning").textContent).toBe("not equal");
        });
    });

    describe("2 - required inputs", function () {
        it("2.1 - validates required inputs", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name" required="required">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);

            // Check validation passes with some input.
            inp.value = "123";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("2.2 - validates required pat-autosuggest inputs on form submit", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="text"
                    name="name"
                    required="required"
                    class="pat-autosuggest"
                    data-pat-autosuggest="words: one, two"
                    hidden
                    />
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);

            // Check validation passes with some input.
            inp.value = "one";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("2.3 - validates required inputs with HTML5 required attribute style", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="name" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("2.4 - can show custom validation messages", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-required: I'm sorry Dave, I can't let you do that."
              >
                <input type="text" name="name" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelector("em.warning").textContent).toBe(
                "I'm sorry Dave, I can't let you do that.",
            );
        });

        it("2.5 - can show custom per-field validation messages", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-required: I'm sorry Dave, I can't let you do that."
              >
                <input type="text" name="name" required data-pat-validation="message-required: Computer says no.">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=name]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelector("em.warning").textContent).toBe("Computer says no.");
        });
    });

    describe("3 - email inputs", function () {
        it("3.1 - validates email inputs", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-email: This value must be a valid email address."
              >
                <input type="email" name="email">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=email]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "invalid email";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelector("em.warning").textContent).toBe(
                "This value must be a valid email address.",
            );

            inp.value = "person@mail.com";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });
    });

    describe("4 - number inputs", function () {
        it("4.1 - validates number limits", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="
                        message-max: This value must be less than or equal to %{count};
                        message-min: This value must be greater than or equal to %{count}
                    "
              >
                <input type="number" min="5" name="min">
                <input type="number" max="5" name="max">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp_min = el.querySelector("[name=min]");
            const inp_max = el.querySelector("[name=max]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // min

            inp_min.value = 4;
            inp_min.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelector("em.warning").textContent).toBe(
                "This value must be greater than or equal to 5",
            );

            inp_min.value = 6;
            inp_min.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // max

            inp_max.value = 6;
            inp_max.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelector("em.warning").textContent).toBe(
                "This value must be less than or equal to 5",
            );

            inp_max.value = 5;
            inp_max.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("4.2 - validates integers", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="number" name="testing" />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=testing]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = 4.5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);

            inp.value = 4;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("4.3 - validates real numbers within steps", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="number" name="testing" step="0.1" />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=testing]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = 4.55;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);

            inp.value = 4.5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);

            inp.value = 4;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("4.4 - validates real number with any number of decimal places.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="number" name="testing" step="any" required />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=testing]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Let's provoke an error first.
            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            inp.value = 3.14159265359;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            inp.value = 3.14;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            inp.value = 3;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("4.5 - Number: Checks for correct usage of error messages.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-number: The value must be an integer.">
                <input type="number" name="testing" />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=testing]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = 4.5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The value must be an integer.",
            );

            inp.value = 5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("4.6 - Number: Checks for the message-integer message alias for message-number.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-integer: The value must be an integer.">
                <input type="number" name="testing" />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=testing]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = 4.5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The value must be an integer.",
            );

            inp.value = 5;
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });
    });

    describe("5 - date inputs", function () {
        // Using ``type="text"`` for date validation as Constraints API
        // ``ValidityState`` information is not updated after programmatically
        // setting values.
        // See: https://twitter.com/thetetet/status/1285239806205755393
        it.skip("5.1 - validates dates with before/after constraints", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                  <input
                        type="date"
                        name="date">
                </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "2020-02-30";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe("Wong date!");
        });

        it("5.2 - validates dates with before/after as min/max attributes with default error message.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="date"
                    name="date"
                    min="2011-11-11"
                    max="2022-02-22"
                    />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // No error when left empty and not required.
            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // No error when left empty and not required.
            inp.value = "2010-10-10";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("5.3 - validates dates with before/after as min/max attributes with custom error message.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="date"
                    name="date"
                    min="2011-11-11"
                    max="2022-02-22"
                    data-pat-validation="message-date: Wong date!"
                    />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // No error when left empty and not required.
            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            inp.value = "2010-10-10";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe("Wong date!");

            inp.value = "2023-02-23";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe("Wong date!");

            inp.value = "2022-01-01";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("5.4.1 - validates dates with before/after as pattern config attributes with custom error message.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="date"
                    name="date"
                    data-pat-validation="message-date: Wong date!; not-before: 2011-11-11; not-after: 2022-02-22"
                    />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // No error when left empty and not required.
            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            inp.value = "2010-10-10";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe("Wong date!");

            inp.value = "2023-02-23";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe("Wong date!");

            inp.value = "2022-01-01";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("5.4.2 - validates dates with before/after as pattern config attributes with NO custom error message, using fixed dates.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="date"
                    name="date"
                    data-pat-validation="
                        not-before: 2011-11-11;
                        not-after: 2022-02-22;
                    " />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // No error when left empty and not required.
            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            inp.value = "2010-10-10";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The date must be after 2011-11-11",
            );

            inp.value = "2023-02-23";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The date must be before 2022-02-22",
            );

            inp.value = "2022-01-01";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("5.4.3 - validates dates with before/after as pattern config attributes with NO custom error message, using labels.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <label>ye date
                    <input
                        type="date"
                        name="date1"
                        data-pat-validation="
                            not-after: [name=date2];
                        " />
                </label>
                <label>woo date
                    <input
                        type="date"
                        name="date2"
                        data-pat-validation="
                            not-before: [name=date1];
                        " />
                </label>
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp1 = el.querySelector("[name=date1]");
            const inp2 = el.querySelector("[name=date2]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp1.value = "2010-10-10";
            inp2.value = "2001-01-01";

            inp1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);

            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The date must be before woo date",
            );

            expect(el.querySelectorAll("em.warning")[1].textContent).toBe(
                "The date must be after ye date",
            );
        });

        it("5.4.4 - validates dates with before/after as pattern config attributes with NO custom error message, using input names.", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="date"
                    name="date1"
                    data-pat-validation="
                        not-after: [name=date2];
                    " />
                <input
                    type="date"
                    name="date2"
                    data-pat-validation="
                        not-before: [name=date1];
                    " />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp1 = el.querySelector("[name=date1]");
            const inp2 = el.querySelector("[name=date2]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp1.value = "2010-10-10";
            inp2.value = "2001-01-01";

            inp1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);

            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The date must be before date2",
            );

            expect(el.querySelectorAll("em.warning")[1].textContent).toBe(
                "The date must be after date1",
            );
        });

        it("5.5 - validates dates with before/after constraints", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                  <input
                        type="date"
                        id="start"
                        name="start"
                        data-pat-validation="
                            not-after: #end;
                            message-date: The start date must on or before the end date.
                        ">
                  <input
                        type="date"
                        id="end"
                        name="end"
                        data-pat-validation="
                            not-before: #start;
                            message-date: The end date must on or before the start date.
                        ">
                </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp_start = el.querySelector("[name=start]");
            const inp_end = el.querySelector("[name=end]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Before/after without required allows for empty dates of the
            // relation.
            inp_start.value = "2020-10-10";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Violate the before/after constraint
            inp_end.value = "2020-10-05";
            inp_end.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The start date must on or before the end date.",
            );
            expect(el.querySelectorAll("em.warning")[1].textContent).toBe(
                "The end date must on or before the start date.",
            );

            // Fulfill the before/after constraint - same date
            inp_start.value = "2020-10-10";
            inp_start.dispatchEvent(events.change_event());
            inp_end.value = "2020-10-10";
            inp_end.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Violate the before/after constraint
            inp_start.value = "2020-10-11";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The start date must on or before the end date.",
            );
            expect(el.querySelectorAll("em.warning")[1].textContent).toBe(
                "The end date must on or before the start date.",
            );

            // Fulfill the before/after constraint - start before end
            inp_start.value = "2020-10-01";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Before/after without required allows for empty dates of the
            // relation.
            inp_start.value = "";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Violate the constraint again...
            inp_start.value = "2020-10-11";
            inp_start.dispatchEvent(events.change_event());
            inp_end.value = "2020-10-10";
            inp_end.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);

            // Clearing one of the optional values should clear all errors.
            inp_start.value = "";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("5.6 - doesn't validate empty optional dates", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="date">
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("5.7 - do require-validate non-empty required dates", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-required: This field is required">
                <input type="text" name="input" required>
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=input]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "This field is required",
            );
        });

        it("5.8 - validates datetime-local with before/after constraints", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                  <input
                        type="datetime-local"
                        id="start"
                        name="start"
                        data-pat-validation="
                            not-after: #end;
                            message-date: The start date/time must on or before the end date/time.
                        ">
                  <input
                        type="datetime-local"
                        id="end"
                        name="end"
                        data-pat-validation="
                            not-before: #start;
                            message-date: The end date/time must on or before the start date/time.
                        ">
                </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp_start = el.querySelector("[name=start]");
            const inp_end = el.querySelector("[name=end]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Before/after without required allows for empty dates of the
            // relation.
            inp_start.value = "2022-01-05T10:00";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Violate the before/after constraint
            inp_end.value = "2022-01-05T09:00";
            inp_end.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The start date/time must on or before the end date/time.",
            );
            expect(el.querySelectorAll("em.warning")[1].textContent).toBe(
                "The end date/time must on or before the start date/time.",
            );

            // Fulfill the before/after constraint - same date
            inp_start.value = "2022-01-05T10:00";
            inp_start.dispatchEvent(events.change_event());
            inp_end.value = "2022-01-05T10:00";
            inp_end.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Violate the before/after constraint
            inp_start.value = "2022-01-05T11:00";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(2);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "The start date/time must on or before the end date/time.",
            );
            expect(el.querySelectorAll("em.warning")[1].textContent).toBe(
                "The end date/time must on or before the start date/time.",
            );

            // Fulfill the before/after constraint - start before end
            inp_start.value = "2022-01-04T10:00";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);

            // Before/after without required allows for empty dates of the
            // relation.
            inp_start.value = "";
            inp_start.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });

        it("5.9 - Do not interpret ``ok-1`` as a valid date.", async function () {
            // This issue popped up in Chrome but not in Firefox.
            // A date like ``ok-1`` was interpreted as ``2000-12-31T23:00:00.000Z``.
            // Explicitly checking for a valid ISO 8601 date fixes this.

            document.body.innerHTML = `
              <form class="pat-validation">
                <input
                    type="date"
                    name="date"
                    data-pat-validation="message-date: Wong date!; not-after: ok-1"
                    />
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=date]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp.value = "2022-01-01";
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });
    });

    describe("6 - radio inputs", function () {
        it("6.1 - validates radio buttons", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="message-required: This field is required">
                <label><input name="colour" required type="radio" value="blue"/> Blue</label>
                <label><input name="colour" required type="radio" value="pink"/> Pink</label>
                <label><input name="colour" required type="radio" value="red"/> Red</label>
                <label><input name="colour" required type="radio" value="yellow"/> yellow</label>
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inps = el.querySelectorAll("[name=colour]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "This field is required",
            );

            inps[0].checked = true;
            el.addEventListener("submit", (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
            el.dispatchEvent(events.submit_event());

            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(0);
        });
    });

    describe("7 - password inputs", function () {
        it("7.1 - can check for password confirmation", async function () {
            document.body.innerHTML = `
              <form class="pat-validation"
                    data-pat-validation="disable-selector:#form-buttons-create">
                <input type="password"
                       name="password">
                <input type="password"
                       name="password-confirmation"
                       data-pat-validation="
                            equality: password;
                            message-equality: I would like this to be equal to %{attribute}
                       ">
                <button id="form-buttons-create" type="submit">Submit</button>
              </form>
            `;

            const el = document.querySelector(".pat-validation");
            const inp_p = el.querySelector("[name=password]");
            const inp_c = el.querySelector("[name=password-confirmation]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            inp_p.value = "foo";
            inp_c.value = "bar";
            inp_c.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(1);
            expect(el.querySelectorAll("em.warning")[0].textContent).toBe(
                "I would like this to be equal to password",
            );
            expect(el.querySelector("#form-buttons-create").disabled).toBe(true);

            inp_c.value = "foo";
            inp_c.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(el.querySelectorAll("em.warning").length).toBe(0);
            expect(el.querySelector("#form-buttons-create").disabled).toBe(false);
        });
    });

    describe("8 - security tests", function () {
        it("8.1 - sanitizes malicious script content in validation messages", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="malicious" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=malicious]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Use the pattern's set_error method which would eventually call set_error_message
            // This simulates setting a custom error message with malicious content
            const malicious_message =
                "Please fill out this field: <script>alert(33)</script>";
            instance.set_error({ input: inp, msg: malicious_message });

            // Manually trigger set_error_message to test the sanitization
            await instance.set_error_message(inp);

            // Check that an error message is shown
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            // Verify the script tag has been sanitized/removed
            const warning_text = el.querySelector("em.warning").textContent;
            expect(warning_text).not.toContain("<script>");
            expect(warning_text).not.toContain("</script>");
            expect(warning_text).not.toContain("alert(33)");

            // The sanitized message should still contain the safe text
            expect(warning_text).toContain("Please fill out this field");

            // Ensure no script elements were actually added to the DOM
            expect(el.querySelectorAll("script").length).toBe(0);
        });

        it("8.2 - sanitizes malicious HTML content in validation messages", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="malicious" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=malicious]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Set malicious HTML content that could execute JavaScript
            const malicious_message =
                'Please fill out this field: <img src="x" onerror="alert(33)">';
            instance.set_error({ input: inp, msg: malicious_message });

            // Manually trigger set_error_message to test the sanitization
            await instance.set_error_message(inp);

            // Check that an error message is shown
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            // Verify the malicious HTML has been sanitized
            const warning_element = el.querySelector("em.warning");
            const warning_text = warning_element.textContent;
            const warning_html = warning_element.innerHTML;

            // The text should not contain the malicious content
            expect(warning_text).not.toContain("onerror");
            expect(warning_text).not.toContain("alert(33)");

            // The HTML should also be sanitized - the dangerous onerror attribute should be removed
            // DOMPurify keeps safe <img> tags but removes dangerous event handlers
            expect(warning_html).not.toContain("onerror");
            expect(warning_html).not.toContain("alert(33)");

            // The safe text should remain
            expect(warning_text).toContain("Please fill out this field");

            // Ensure no img elements with onerror were added
            const imgs_with_onerror = document.querySelectorAll("img[onerror]");
            expect(imgs_with_onerror.length).toBe(0);
        });

        it("8.3 - preserves safe HTML content in validation messages", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="safe" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=safe]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Set a validation message with safe HTML content (like emphasis)
            const safe_message =
                "This field is <strong>required</strong> and must be filled out.";
            instance.set_error({ input: inp, msg: safe_message });

            // Trigger set_error_message
            await instance.set_error_message(inp);

            // Check that an error message is shown
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            const warning_element = el.querySelector("em.warning");
            const warning_text = warning_element.textContent;
            const warning_html = warning_element.innerHTML;

            // The text content should contain the message without HTML tags
            expect(warning_text).toContain(
                "This field is required and must be filled out.",
            );

            // The innerHTML should contain the safe HTML (DOMPurify allows <strong> by default)
            expect(warning_html).toContain("<strong>required</strong>");
        });

        it("8.4 - handles validation messages from browser's built-in validation", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="email" name="email" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=email]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Set an invalid email that would trigger browser validation
            // and potentially include the malicious input in the validation message
            inp.value = '<script>alert("xss")</script>@example.com';

            // Trigger validation
            inp.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            // Check that an error message is shown
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            const warning_text = el.querySelector("em.warning").textContent;

            // Verify the script content has been sanitized from the validation message
            expect(warning_text).not.toContain("<script>");
            expect(warning_text).not.toContain("</script>");
            expect(warning_text).not.toContain('alert("xss")');

            // Ensure no script elements were added to the DOM
            expect(el.querySelectorAll("script").length).toBe(0);
        });

        it("8.5 - sanitizes example malicious script that would execute", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="example" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=example]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Set the exact example from the user's request
            const malicious_message = "Value is invalid: <script>alert(33)</script>";
            instance.set_error({ input: inp, msg: malicious_message });

            // Trigger set_error_message to test the sanitization
            await instance.set_error_message(inp);

            // Check that an error message is shown
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            // Verify the script content has been completely sanitized
            const warning_element = el.querySelector("em.warning");
            const warning_text = warning_element.textContent;
            const warning_html = warning_element.innerHTML;

            // Verify no script execution
            expect(warning_text).not.toContain("<script>");
            expect(warning_text).not.toContain("</script>");
            expect(warning_text).not.toContain("alert(33)");

            // HTML should also be clean
            expect(warning_html).not.toContain("<script>");
            expect(warning_html).not.toContain("</script>");

            // The safe part of the message should remain
            expect(warning_text).toContain("Value is invalid");

            // Ensure no script elements were added to the DOM
            expect(document.querySelectorAll("script").length).toBe(0);
        });

        it("8.6 - sanitizes malicious content in browser validationMessage property", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input type="text" name="browser" required>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const inp = el.querySelector("[name=browser]");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Simulate browser validation message with malicious content
            // This could happen if browser includes user input in validation message
            inp.value = "";

            // Mock the validationMessage property to contain malicious content
            // This simulates what Chrome might do
            Object.defineProperty(inp, "validationMessage", {
                value: 'Please fill out this field. Input: <script>alert("malicious")</script>',
                configurable: true,
            });

            // Trigger validation through the pattern
            instance.check_input({ input: inp });
            await utils.timeout(1); // wait for async to settle.

            // Check that an error message is shown
            expect(el.querySelectorAll("em.warning").length).toBe(1);

            const warning_text = el.querySelector("em.warning").textContent;

            // Verify the script has been sanitized
            expect(warning_text).not.toContain("<script>");
            expect(warning_text).not.toContain("</script>");
            expect(warning_text).not.toContain('alert("malicious")');

            // Safe content should remain
            expect(warning_text).toContain("Please fill out this field");

            // No scripts should be in the DOM
            expect(document.querySelectorAll("script").length).toBe(0);
        });
    });

    describe("9 - Listeners", function () {
        afterEach(function () {
            document.body.innerHTML = "";
        });

        const document_listener_ids = (instance) =>
            [...(event_listener_map.get(document)?.keys() || [])].filter((id) =>
                id.startsWith(`validation--${instance.uuid}--`),
            );

        it("9.1 - Removing the form removes all listeners.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                    <input name="i1" required />
                    <select name="i2" required><option value="">-</option></select>
                </form>
            `;
            const el = document.querySelector(".pat-validation");
            const [i1, i2] = el.querySelectorAll("[name]");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // The submit listener on the form.
            expect(event_listener_map.get(el).size).toBe(1);
            // No listeners on the inputs - events are delegated.
            expect(event_listener_map.has(i1)).toBe(false);
            expect(event_listener_map.has(i2)).toBe(false);
            // The input, change and focusout listeners on the document.
            expect(document_listener_ids(instance).length).toBe(3);

            el.remove();
            await utils.timeout(1);

            expect(instance.destroyed).toBe(true);
            expect(event_listener_map.has(el)).toBe(false);
            expect(document_listener_ids(instance).length).toBe(0);
        });

        it("9.2 - Inputs added later are validated without own listeners.", async function () {
            document.body.innerHTML = `
                <form class="pat-validation">
                    <input name="i1" required />
                </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const i2 = document.createElement("input");
            i2.name = "i2";
            i2.required = true;
            el.appendChild(i2);

            const spy_check_input = jest.spyOn(instance, "check_input");
            i2.dispatchEvent(events.input_event());
            await utils.timeout(instance.options.delay + 1); // wait for the debouncer.

            expect(spy_check_input).toHaveBeenCalledTimes(1);
            expect(spy_check_input.mock.calls[0][0].input).toBe(i2);
            expect(event_listener_map.has(i2)).toBe(false);
        });
    });

    describe("10 - min/max value validation", function () {
        it("10.1 - validate min and max number of checked checkboxes", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <fieldset
                    data-pat-validation="
                        min-values: 2;
                        max-values: 3;
                        message-min-values: Please select at least 2 options;
                        message-max-values: Please select at most 3 options;
                    "
                  >
                    <input type="checkbox" name="check" value="1">
                    <input type="checkbox" name="check" value="2">
                    <input type="checkbox" name="check" value="3">
                    <input type="checkbox" name="check" value="4">
                </fieldset>
              </form>
            `;

            const form = document.querySelector("form");
            const check1 = form.querySelector("[name=check][value='1']");
            const check2 = form.querySelector("[name=check][value='2']");
            const check3 = form.querySelector("[name=check][value='3']");
            const check4 = form.querySelector("[name=check][value='4']");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            check1.checked = true;
            check1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(true);
            expect(check2.matches(":invalid")).toBe(true);
            expect(check3.matches(":invalid")).toBe(true);
            expect(check4.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelectorAll("em.warning")[0].textContent).toBe(
                "Please select at least 2 options"
            );

            check2.checked = true;
            check2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(false);
            expect(check2.matches(":invalid")).toBe(false);
            expect(check3.matches(":invalid")).toBe(false);
            expect(check4.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);

            check3.checked = true;
            check3.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(false);
            expect(check2.matches(":invalid")).toBe(false);
            expect(check3.matches(":invalid")).toBe(false);
            expect(check4.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);

            check4.checked = true;
            check4.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(true);
            expect(check2.matches(":invalid")).toBe(true);
            expect(check3.matches(":invalid")).toBe(true);
            expect(check4.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelectorAll("em.warning")[0].textContent).toBe(
                "Please select at most 3 options"
            );

            check4.checked = false;
            check4.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(false);
            expect(check2.matches(":invalid")).toBe(false);
            expect(check3.matches(":invalid")).toBe(false);
            expect(check4.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);
        });

        it("10.2 - validate min and max number with mixed inputs", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <fieldset
                    data-pat-validation="
                        min-values: 2;
                        max-values: 3;
                        message-min-values: Please select at least 2 options;
                        message-max-values: Please select at most 3 options;
                    "
                  >
                    <input id="i1" name="multiple" type="radio" value="1">
                    <input id="i2" name="multiple" type="checkbox" value="4">
                    <select id="i3" name="multiple" multiple>
                        <option id="i31" value="5">1</option>
                    </select>
                    <input id="i4" name="multiple">
                    <textarea id="i5" name="multiple"></textarea>
                </fieldset>
              </form>
            `;

            const form = document.querySelector("form");
            const id1 = form.querySelector("#i1");
            const id2 = form.querySelector("#i2");
            const id3 = form.querySelector("#i3");
            const id31 = form.querySelector("#i31");
            const id4 = form.querySelector("#i4");
            const id5 = form.querySelector("#i5");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            id1.checked = true;
            id1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(true);
            expect(id2.matches(":invalid")).toBe(true);
            expect(id3.matches(":invalid")).toBe(true);
            expect(id4.matches(":invalid")).toBe(true);
            expect(id5.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelectorAll("em.warning")[0].textContent).toBe(
                "Please select at least 2 options"
            );

            id2.checked = true;
            id2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(false);
            expect(id2.matches(":invalid")).toBe(false);
            expect(id3.matches(":invalid")).toBe(false);
            expect(id4.matches(":invalid")).toBe(false);
            expect(id5.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);

            id31.selected = true;
            id3.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(false);
            expect(id2.matches(":invalid")).toBe(false);
            expect(id3.matches(":invalid")).toBe(false);
            expect(id4.matches(":invalid")).toBe(false);
            expect(id5.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);

            id4.value = "okay";
            id4.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(true);
            expect(id2.matches(":invalid")).toBe(true);
            expect(id3.matches(":invalid")).toBe(true);
            expect(id4.matches(":invalid")).toBe(true);
            expect(id5.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelectorAll("em.warning")[0].textContent).toBe(
                "Please select at most 3 options"
            );

            id2.checked = false;
            id2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(false);
            expect(id2.matches(":invalid")).toBe(false);
            expect(id3.matches(":invalid")).toBe(false);
            expect(id4.matches(":invalid")).toBe(false);
            expect(id5.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);

            id5.value = "okay";
            id4.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(true);
            expect(id2.matches(":invalid")).toBe(true);
            expect(id3.matches(":invalid")).toBe(true);
            expect(id4.matches(":invalid")).toBe(true);
            expect(id5.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelectorAll("em.warning")[0].textContent).toBe(
                "Please select at most 3 options"
            );

            id4.value = "";
            id4.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(id1.matches(":invalid")).toBe(false);
            expect(id2.matches(":invalid")).toBe(false);
            expect(id3.matches(":invalid")).toBe(false);
            expect(id4.matches(":invalid")).toBe(false);
            expect(id5.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);
        });

        it("10.3 - supports a value of 0 and replaces %{count}", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <fieldset data-pat-validation="max-values: 0">
                    <input type="checkbox" name="check" value="1">
                    <input type="checkbox" name="check" value="2">
                </fieldset>
              </form>
            `;

            const form = document.querySelector("form");
            const check1 = form.querySelector("[name=check][value='1']");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            check1.checked = true;
            check1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelector("em.warning").textContent).toBe(
                "You need to select at most 0 item(s)."
            );

            check1.checked = false;
            check1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(check1.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);
        });

        it("10.4 - does not count hidden inputs, disabled inputs and buttons", async function () {
            // A hidden input with the same name as the checkboxes is a common
            // pattern to submit a default value if no checkbox is checked.
            document.body.innerHTML = `
              <form class="pat-validation">
                <fieldset
                    data-pat-validation="
                        min-values: 1;
                        max-values: 1;
                        message-min-values: too few;
                        message-max-values: too many;
                    "
                  >
                    <input type="hidden" name="check" value="0">
                    <input id="c1" type="checkbox" name="check" value="1">
                    <input id="c2" type="checkbox" name="check" value="2" checked disabled>
                    <input type="submit" name="check" value="3">
                    <input type="button" name="check" value="4">
                    <input type="reset" name="check" value="5">
                    <input type="image" name="check" value="6" alt="go">
                </fieldset>
              </form>
            `;

            const form = document.querySelector("form");
            const c1 = form.querySelector("#c1");

            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            // No enabled checkbox is checked.
            const submit_event = events.submit_event();
            form.dispatchEvent(submit_event);
            await utils.timeout(1); // wait a tick for async to settle.

            expect(submit_event.defaultPrevented).toBe(true);
            expect(c1.matches(":invalid")).toBe(true);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
            expect(form.querySelector("em.warning").textContent).toBe("too few");

            // One enabled checkbox is checked. The disabled checked one does
            // not count towards max-values.
            c1.checked = true;
            c1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(c1.matches(":invalid")).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(0);
        });
    });

    describe("11 - min/max values do not hide errors of other inputs", function () {
        it("11.1 - keeps the error of a required input in a fieldset with min-values", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <fieldset data-pat-validation="min-values: 1">
                  <input name="name" required>
                  <label><input type="checkbox" name="agree" checked> Agree</label>
                </fieldset>
                <button>Submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelector("[name=name]").validity.valid).toBe(false);
            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("11.2 - keeps the error of a required input with min-values on the form", async function () {
            document.body.innerHTML = `
              <form class="pat-validation" data-pat-validation="min-values: 1">
                <input name="name" required>
                <input name="city" value="Innsbruck">
                <button>Submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });

        it("11.3 - keeps the equality error of an input in a fieldset with min-values", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="password" value="secret">
                <fieldset data-pat-validation="min-values: 1">
                  <input name="confirm" value="other"
                         data-pat-validation="equality: password">
                  <input name="hint" value="a hint">
                </fieldset>
                <button>Submit</button>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.dispatchEvent(events.submit_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(el.querySelector("[name=confirm]").validity.valid).toBe(false);
            expect(el.querySelectorAll("em.warning").length).toBe(1);
        });
    });

    describe("12 - siblings", function () {
        it("12.1 - returns the inputs with the same name, also outside the form", async function () {
            document.body.innerHTML = `
              <form class="pat-validation" id="form">
                <input type="checkbox" name="a" id="a1">
                <input type="checkbox" name="b" id="a">
                <fieldset>
                  <input type="checkbox" name="a" id="a2">
                </fieldset>
                <button name="a">Submit</button>
              </form>
              <input type="checkbox" name="a" id="a3" form="form">
              <input type="checkbox" name="a" id="a4">
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            // Not the input with the id "a", not the button with the name "a"
            // and not the input which is not associated with the form.
            const siblings = instance.siblings(document.querySelector("#a1"));
            expect(siblings.map((it) => it.id)).toEqual(["a1", "a2", "a3"]);
        });

        it("12.2 - returns a single input or select", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="a" id="a">
                <select name="s" id="s" multiple>
                  <option>1</option>
                  <option>2</option>
                </select>
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const input = document.querySelector("#a");
            const select = document.querySelector("#s");
            expect(instance.siblings(input)).toEqual([input]);
            expect(instance.siblings(select)).toEqual([select]);
        });

        it("12.3 - returns only the input itself if it has no name", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input id="a">
                <input id="b">
              </form>
            `;
            const el = document.querySelector(".pat-validation");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const input = document.querySelector("#a");
            expect(instance.siblings(input)).toEqual([input]);
        });
    });

    describe("13 - same-named inputs keep their own errors", function () {
        const date_time_form = (extra = "") => `
          <form class="pat-validation" ${extra}>
            <input id="s" type="date" name="start" value="2014-12-25"
                   data-pat-validation="not-after: #e; message-date: start after end" />
            <input id="st" type="time" name="start" value="10:00" />
            <input id="e" type="date" name="end" value="2010-12-22"
                   data-pat-validation="not-before: #s; message-date: end before start" />
            <input id="et" type="time" name="end" value="11:00" />
            <button>submit</button>
          </form>`;

        it("13.1 - keeps not-after/not-before errors of date inputs next to same-named time inputs", async function () {
            document.body.innerHTML = date_time_form();
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            const submit_event = events.submit_event();
            form.dispatchEvent(submit_event);
            await utils.timeout(1); // wait a tick for async to settle.

            expect(submit_event.defaultPrevented).toBe(true);
            expect(form.querySelector("#s").validity.valid).toBe(false);
            expect(form.querySelector("#e").validity.valid).toBe(false);
            expect(form.querySelector("#st").validity.valid).toBe(true);
            expect(form.querySelector("#et").validity.valid).toBe(true);
            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(2);
            expect(warnings[0].textContent).toBe("start after end");
            expect(warnings[0].previousElementSibling.id).toBe("s");
            expect(warnings[1].textContent).toBe("end before start");
            expect(warnings[1].previousElementSibling.id).toBe("e");
            expect(form.querySelector("button").disabled).toBe(true);
        });

        it("13.2 - a live event on the time input does not clear the error of the date input", async function () {
            document.body.innerHTML = date_time_form();
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            const inp_s = form.querySelector("#s");
            inp_s.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(inp_s.validity.valid).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(2);

            const inp_st = form.querySelector("#st");
            inp_st.dispatchEvent(events.focusout_event());
            await utils.timeout(1); // wait a tick for async to settle.
            inp_st.dispatchEvent(events.input_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(inp_s.validity.valid).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(2);
            expect(form.querySelector("button").disabled).toBe(true);
        });

        it("13.3 - keeps the date errors when the inputs also have min-values", async function () {
            document.body.innerHTML = date_time_form(
                `data-pat-validation="min-values: 1"`,
            );
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            await instance.validate_all();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(form.querySelector("#s").validity.valid).toBe(false);
            expect(form.querySelector("#e").validity.valid).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(2);

            // The group error appears once the own errors are gone.
            form.querySelector("#s").value = "";
            form.querySelector("#st").value = "";
            form.querySelector("#st").dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            form.querySelector("#s").dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(1);
            expect(warnings[0].textContent).toBe(
                "You need to select at least 1 item(s).",
            );
            expect(warnings[0].previousElementSibling.id).toBe("st");
            expect(form.querySelector("#e").validity.valid).toBe(true);
        });

        it("13.4 - keeps the required error of one of two same-named text inputs", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input id="a1" name="a" required>
                <input id="a2" name="a" value="filled">
                <button>submit</button>
              </form>`;
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            await instance.validate_all();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(form.querySelector("#a1").validity.valid).toBe(false);
            expect(form.querySelector("#a2").validity.valid).toBe(true);
            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(1);
            expect(warnings[0].previousElementSibling.id).toBe("a1");

            // Checking the other input keeps the error.
            form.querySelector("#a2").dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(form.querySelector("#a1").validity.valid).toBe(false);
            expect(form.querySelectorAll("em.warning").length).toBe(1);
        });

        it("13.5 - keeps the group error when min-values is set on only one input", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input id="t1" name="t" data-pat-validation="min-values: 2">
                <input id="t2" name="t">
                <input id="t3" name="t">
                <button>submit</button>
              </form>`;
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            const t1 = form.querySelector("#t1");
            const t3 = form.querySelector("#t3");
            t1.value = "one";
            t1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(form.querySelectorAll("em.warning").length).toBe(1);

            t3.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            for (const inp of form.querySelectorAll("[name=t]")) {
                expect(inp.validity.valid).toBe(false);
            }
            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(1);
            expect(warnings[0].previousElementSibling.id).toBe("t3");

            t3.value = "two";
            t3.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            for (const inp of form.querySelectorAll("[name=t]")) {
                expect(inp.validity.valid).toBe(true);
            }
            expect(form.querySelectorAll("em.warning").length).toBe(0);
        });

        it("13.6 - keeps the own error of a checkbox in a min-values group", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input name="pw" value="secret">
                <fieldset data-pat-validation="min-values: 2">
                  <input id="c1" type="checkbox" name="c" value="other" checked
                         data-pat-validation="equality: pw">
                  <input id="c2" type="checkbox" name="c" value="2">
                </fieldset>
                <button>submit</button>
              </form>`;
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            const c1 = form.querySelector("#c1");
            const c2 = form.querySelector("#c2");
            c1.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(c1.validity.valid).toBe(false);

            // Fulfill min-values. The equality error of c1 must stay.
            c2.checked = true;
            c2.dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.

            expect(c1.validity.valid).toBe(false);
            expect(c2.validity.valid).toBe(true);
            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(1);
            expect(warnings[0].previousElementSibling.id).toBe("c1");
        });

        it("13.7 - shows one message for a required radio group, also when checked via another member", async function () {
            document.body.innerHTML = `
              <form class="pat-validation">
                <input id="r1" type="radio" name="r" value="1" required>
                <input id="r2" type="radio" name="r" value="2" required>
                <input id="r3" type="radio" name="r" value="3" required>
                <button>submit</button>
              </form>`;
            const form = document.querySelector("form");
            const instance = new Pattern(form);
            await events.await_pattern_init(instance);

            await instance.validate_all();
            await utils.timeout(1); // wait a tick for async to settle.
            const warnings = form.querySelectorAll("em.warning");
            expect(warnings.length).toBe(1);
            expect(warnings[0].previousElementSibling.id).toBe("r3");

            form.querySelector("#r2").checked = true;
            form.querySelector("#r2").dispatchEvent(events.change_event());
            await utils.timeout(1); // wait a tick for async to settle.
            expect(form.querySelectorAll("em.warning").length).toBe(0);
            expect(form.querySelector("button").disabled).toBe(false);
        });
    });
});
