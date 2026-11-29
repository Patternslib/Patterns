import Pattern from "./push";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

const push_event = (push_id) => {
    return new CustomEvent("push", { detail: { body: push_id } });
};

describe("pat-push", function () {
    let original_fetch;

    beforeEach(function () {
        original_fetch = global.fetch;
        global.fetch = jest.fn().mockImplementation(async () => {
            return {
                text: async () => "<p>pushed</p>",
            };
        });
    });

    afterEach(function () {
        global.fetch = original_fetch;
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    it("1 - Replaces the content on a matching push event.", async function () {
        document.body.innerHTML = `
            <div class="pat-push" data-pat-push="push-id: counter; url: /counter">
                <p>initial</p>
            </div>
        `;
        const el = document.querySelector(".pat-push");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        document.body.dispatchEvent(push_event("counter"));
        await utils.timeout(1);

        expect(global.fetch).toHaveBeenCalledWith("/counter");
        expect(el.innerHTML).toBe("<p>pushed</p>");
    });

    it("2 - Appends the content in append mode.", async function () {
        document.body.innerHTML = `
            <div class="pat-push" data-pat-push="push-id: counter; url: /counter; mode: append"><p>initial</p></div>
        `;
        const el = document.querySelector(".pat-push");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        document.body.dispatchEvent(push_event("counter"));
        await utils.timeout(1);

        expect(el.innerHTML).toBe("<p>initial</p><p>pushed</p>");
    });

    it("3 - Ignores push events with another push id.", async function () {
        document.body.innerHTML = `
            <div class="pat-push" data-pat-push="push-id: counter; url: /counter"><p>initial</p></div>
        `;
        const el = document.querySelector(".pat-push");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        document.body.dispatchEvent(push_event("other"));
        await utils.timeout(1);

        expect(global.fetch).not.toHaveBeenCalled();
        expect(el.innerHTML).toBe("<p>initial</p>");
    });

    it("4 - Submits a form on a matching push event.", async function () {
        document.body.innerHTML = `
            <form class="pat-push" data-pat-push="push-id: counter; url: /counter"></form>
        `;
        const el = document.querySelector(".pat-push");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        let submitted = false;
        el.addEventListener("submit", (e) => {
            e.preventDefault();
            submitted = true;
        });

        document.body.dispatchEvent(push_event("counter"));
        await utils.timeout(1);

        expect(submitted).toBe(true);
        expect(global.fetch).not.toHaveBeenCalled();
    });

    it("5 - Does not request a notification permission if it was already granted.", async function () {
        global.Notification = { permission: "granted" };
        const spy_add = jest.spyOn(events, "add_event_listener");

        document.body.innerHTML = `
            <div class="pat-push" data-pat-push="push-id: counter; url: /counter; mode: desktop-notification"></div>
        `;
        const el = document.querySelector(".pat-push");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const ids = spy_add.mock.calls.map((call) => call[2]);
        expect(ids).not.toContain(
            "pat-push__desktop-notification__request_for_permission"
        );
        delete global.Notification;
    });

    it("6 - Requests a notification permission if not yet decided.", async function () {
        global.Notification = { permission: "default" };
        const spy_add = jest.spyOn(events, "add_event_listener");

        document.body.innerHTML = `
            <div class="pat-push" data-pat-push="push-id: counter; url: /counter; mode: desktop-notification"></div>
        `;
        const el = document.querySelector(".pat-push");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const ids = spy_add.mock.calls.map((call) => call[2]);
        expect(ids).toContain("pat-push__desktop-notification__request_for_permission");
        events.remove_event_listener(
            document,
            "pat-push__desktop-notification__request_for_permission"
        );
        delete global.Notification;
    });

    describe("7 - Destroy", function () {
        it("7.1 - Does not handle push events anymore after being destroyed.", async function () {
            document.body.innerHTML = `
                <div class="pat-push" data-pat-push="push-id: counter; url: /counter"><p>initial</p></div>
            `;
            const el = document.querySelector(".pat-push");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            instance.destroy();
            expect(el["pattern-push"]).toBeUndefined();

            document.body.dispatchEvent(push_event("counter"));
            await utils.timeout(1);

            expect(global.fetch).not.toHaveBeenCalled();
            expect(el.innerHTML).toBe("<p>initial</p>");
        });

        it("7.2 - Is destroyed when removed from the DOM.", async function () {
            document.body.innerHTML = `
                <div><div class="pat-push" data-pat-push="push-id: counter; url: /counter"></div></div>
            `;
            const el = document.querySelector(".pat-push");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);

            document.body.dispatchEvent(push_event("counter"));
            await utils.timeout(1);
            expect(global.fetch).not.toHaveBeenCalled();
        });

        it("7.3 - Does not inject content after being destroyed while fetching.", async function () {
            document.body.innerHTML = `
                <div class="pat-push" data-pat-push="push-id: counter; url: /counter"><p>initial</p></div>
            `;
            const el = document.querySelector(".pat-push");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            document.body.dispatchEvent(push_event("counter"));
            instance.destroy();
            await utils.timeout(1);

            expect(global.fetch).toHaveBeenCalled();
            expect(el.innerHTML).toBe("<p>initial</p>");
        });
    });
});
