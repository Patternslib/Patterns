import events from "../../core/events";
import utils from "../../core/utils";
import pat_modal from "../modal/modal--implementation";
import registry from "../../core/registry";

import Pattern from "./close-panel";
import "../tooltip/tooltip";

describe("pat close-panel", function () {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("1 - Closes a modal's panel.", async function () {
        document.body.innerHTML = `
              <div id="pat-modal" class="pat-modal">
                <button id="close-modal" class="close-panel">close</button>
                <a class="pat-tooltip"
                    title="okay-ish"
                    data-pat-tooltip="closing: close-button">
                </a>
              </div>
            `;

        registry.scan(document.body); // Also need to instantiate close-panel
        await utils.timeout(1); // wait a tick async to settle.

        // Open the tooltip
        document.querySelector(".pat-tooltip").click();
        await utils.timeout(1); // wait a tick async to settle.
        expect(document.querySelectorAll(".tooltip-container").length).toBe(1);
        expect(document.querySelectorAll(".tooltip-container .pat-tooltip--close-button.close-panel").length).toBe(1); // prettier-ignore

        document.querySelector(".pat-tooltip--close-button").click();
        await utils.timeout(1); // close-button is async - wait for it.
        await utils.timeout(1); // hide is async - wait for it.
        expect(document.querySelectorAll(".tooltip-container").length).toBe(0);
        expect(document.querySelectorAll(".tooltip-container .pat-tooltip--close-button").length).toBe(0); // prettier-ignore

        document.querySelector("#close-modal").click();
        await utils.timeout(1); // close-button is async - wait for it.
        await utils.timeout(1); // destroy is async - wait for it.
        expect(document.querySelectorAll(".pat-modal").length).toBe(0);
    });

    it("2 - Closes a dialog's panel.", async function () {
        document.body.innerHTML = `
              <dialog open>
                <button class="close-panel">close</button>
              </div>
            `;

        registry.scan(document.body); // Also need to instantiate close-panel
        await utils.timeout(1); // wait a tick async to settle.

        const dialog = document.querySelector("dialog");

        expect(dialog.open).toBe(true);

        document.querySelector(".close-panel").click();
        await utils.timeout(1); // close-button is async - wait for it.

        expect(dialog.open).toBe(false);
    });

    describe("3 - Prevents closing a panel with an invalid form when submitting but allow to cancel and close.", function () {
        it("3.1 - ... when the cancel button is not a submit button", async function () {
            const spy_close_modal = jest.spyOn(pat_modal.prototype, "close");

            document.body.innerHTML = `
              <div class="pat-modal">
                <form action="." class="pat-validation">
                  <input name="ok" required />
                  <button class="close-panel submit">submit</button>
                  <button class="close-panel cancel" type="button">cancel</button>
                </form>
              </div>
            `;
            const el = document.querySelector("form");

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            el.querySelector("button.submit").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).not.toHaveBeenCalled();

            // A non-submit close-panel button does not check for validity.
            el.querySelector("button.cancel").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).toHaveBeenCalled();

            spy_close_modal.mockRestore();
        });

        it("3.2 - ... when the cancel button is a submit button but has the formnovalidate attribute set", async function () {
            const spy_close_modal = jest.spyOn(pat_modal.prototype, "close");

            document.body.innerHTML = `
              <div class="pat-modal">
                <form action="." class="pat-validation">
                  <input name="ok" required />
                  <button class="close-panel submit">submit</button>
                  <button class="close-panel cancel" formnovalidate>cancel</button>
                </form>
              </div>
            `;
            const el = document.querySelector("form");

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            el.querySelector("button.submit").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).not.toHaveBeenCalled();

            // A non-submit close-panel button does not check for validity.
            el.querySelector("button.cancel").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).toHaveBeenCalled();

            spy_close_modal.mockRestore();
        });

        it("3.3 - ... when the cancel button is a submit input but has the formnovalidate attribute set", async function () {
            const spy_close_modal = jest.spyOn(pat_modal.prototype, "close");

            document.body.innerHTML = `
              <div class="pat-modal">
                <form action="." class="pat-validation">
                  <input name="ok" required />
                  <button class="close-panel submit">submit</button>
                  <input type="submit" value="cancel" class="close-panel cancel" formnovalidate />
                </form>
              </div>
            `;
            const el = document.querySelector("form");

            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            el.querySelector("button.submit").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).not.toHaveBeenCalled();

            // A non-submit close-panel button does not check for validity.
            el.querySelector("input.cancel").click();
            await utils.timeout(1); // wait a tick for async to settle.

            expect(spy_close_modal).toHaveBeenCalled();

            spy_close_modal.mockRestore();
        });
    });

    it("4 - Dispatches a close-panel event on click.", async function () {
        document.body.innerHTML = `
            <div class="panel">
                <button type="button" class="close-panel">close</button>
            </div>
        `;
        const el = document.querySelector(".close-panel");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const callback = jest.fn();
        document.querySelector(".panel").addEventListener("close-panel", callback);

        el.click();
        await utils.timeout(1); // close-button is async - wait for it.
        expect(callback).toHaveBeenCalledTimes(1);
    });

    it("5 - Removes the event listeners on destroy.", async function () {
        document.body.innerHTML = `
            <dialog open>
                <button type="button" class="close-panel">close</button>
            </dialog>
        `;
        const dialog = document.querySelector("dialog");
        const el = document.querySelector(".close-panel");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const callback = jest.fn();
        dialog.addEventListener("close-panel", callback);

        instance.destroy();

        // The click does not dispatch close-panel anymore.
        el.click();
        await utils.timeout(1); // close-button is async - wait for it.
        expect(callback).not.toHaveBeenCalled();

        // The dialog is not closed via close-panel events from other sources
        // anymore.
        dialog.dispatchEvent(new Event("close-panel"));
        expect(dialog.open).toBe(true);
    });
});
