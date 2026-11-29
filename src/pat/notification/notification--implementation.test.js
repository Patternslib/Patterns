import Pattern from "./notification--implementation";
import dom from "../../core/dom";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat notification", function () {
    afterEach(() => {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    it("Gets initialized and will disappear as per default settings.", async function () {
        document.body.innerHTML = `
          <p class="pat-notification">
              okay
          </p>
        `;

        const el = document.querySelector(".pat-notification");
        expect(el.parentNode).toBe(document.body);

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        await utils.timeout(1); // wait for close-panel to initialize.
        const spy_remove = jest.spyOn(instance, "remove");

        expect(el.parentNode).not.toBe(document.body);
        expect(el.parentNode.classList.contains("pat-notification-panel")).toBe(true);
        expect(instance.panel).toBe(el.parentNode);

        const btn_close = el.parentNode.querySelector(".close-panel");
        expect(btn_close).not.toBe(null);
        btn_close.click();

        await utils.timeout(1); // close-button is async - wait for it.

        expect(spy_remove).toHaveBeenCalled();
    });

    it("Moves banner notifications to the banner container.", async function () {
        document.body.innerHTML = `
          <p class="pat-notification" data-pat-notification="type: banner">
              okay
          </p>
        `;

        const el = document.querySelector(".pat-notification");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const container = document.querySelector("#pat-notification-banners");
        expect(container).toBeTruthy();
        expect(el.parentNode.parentNode).toBe(container);
        expect(instance.destroyed).toBe(false);
    });

    it("Creates notification panels with unique ids.", async function () {
        document.body.innerHTML = `
          <p class="pat-notification one">one</p>
          <p class="pat-notification two">two</p>
        `;

        const instance1 = new Pattern(document.querySelector(".one"));
        const instance2 = new Pattern(document.querySelector(".two"));
        await events.await_pattern_init(instance1);
        await events.await_pattern_init(instance2);

        expect(instance1.panel.id).toMatch(/^pat-notification-\d+$/);
        expect(instance2.panel.id).toMatch(/^pat-notification-\d+$/);
        expect(instance1.panel.id).not.toBe(instance2.panel.id);
    });

    it("Stops the healing timer when destroyed.", async function () {
        document.body.innerHTML = `
          <p class="pat-notification" data-pat-notification="healing: 300ms">
              okay
          </p>
        `;

        const el = document.querySelector(".pat-notification");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        await utils.timeout(250); // fade-in animation, start the timer.
        const spy_remove = jest.spyOn(instance, "remove");

        expect(dom.get_data(instance.panel, "timer")).toBeTruthy();

        instance.destroy();
        await utils.timeout(400);

        expect(spy_remove).not.toHaveBeenCalled();
    });

    it("Stops the healing timer when removed from the DOM.", async function () {
        document.body.innerHTML = `
          <p class="pat-notification" data-pat-notification="healing: 300ms">
              okay
          </p>
        `;

        const el = document.querySelector(".pat-notification");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        await utils.timeout(250); // fade-in animation, start the timer.
        const spy_remove = jest.spyOn(instance, "remove");

        instance.panel.remove();
        await utils.timeout(400);

        expect(instance.destroyed).toBe(true);
        expect(spy_remove).not.toHaveBeenCalled();
    });

    it("Removes the notification after the healing time.", async function () {
        document.body.innerHTML = `
          <p class="pat-notification" data-pat-notification="healing: 300ms">
              okay
          </p>
        `;

        const el = document.querySelector(".pat-notification");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        const spy_remove = jest.spyOn(instance, "remove");

        await utils.timeout(650); // fade-in animation and healing time.

        expect(spy_remove).toHaveBeenCalledWith(instance.panel);
    });
});
