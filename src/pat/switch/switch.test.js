import Pattern from "./switch";
import $ from "jquery";
import { jest } from "@jest/globals";
import events from "../../core/events";

describe("pat-switch", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        window.localStorage.clear();
        jest.restoreAllMocks();
    });

    describe("When the switch is clicked", function () {
        describe("if the switch is a hyperlink", function () {
            it("the default click action is prevented", async function () {
                document.body.innerHTML = `
                    <a
                        href=""
                        class="pat-switch"
                        data-pat-switch="#lab on off">test</a>
                    <div id="lab"></div>
                `;
                const el = document.querySelector("a");

                const instance = new Pattern(el);
                await events.await_pattern_init(instance);
                const spy_go = jest.spyOn(instance, "_go");

                const ev = new Event("click", { cancelable: true });
                el.dispatchEvent(ev);

                expect(spy_go).toHaveBeenCalled();
                expect(ev.defaultPrevented).toBe(true);
            });
        });

        describe("if the switch is not a hyperlink", function () {
            it("the default click action is not prevented", async function () {
                document.body.innerHTML = `
                    <button
                        class="pat-switch"
                        data-pat-switch="#lab on off">test</button>
                    <div id="lab"></div>
                `;
                const el = document.querySelector("button");

                const instance = new Pattern(el);
                await events.await_pattern_init(instance);
                const spy_go = jest.spyOn(instance, "_go");

                const ev = new Event("click", { cancelable: true });
                el.dispatchEvent(ev);

                expect(spy_go).toHaveBeenCalled();
                expect(ev.defaultPrevented).toBe(false);
            });
        });

        it("adds and removes the classes", async function () {
            document.body.innerHTML = `
                <button
                    class="pat-switch"
                    data-pat-switch="#target foo bar">test</button>
                <div id="target" class="foo"></div>
            `;
            const el = document.querySelector("button");
            const target = document.querySelector("#target");

            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.click();
            expect(target.classList.contains("foo")).toBe(false);
            expect(target.classList.contains("bar")).toBe(true);
        });
    });

    describe("_validateOptions", function () {
        it("Bad options", function () {
            const instance = new Pattern(document.createElement("div"));
            const options = instance._validateOptions([{}]);
            expect(options).toEqual([]);
        });

        it("Mix valid and invalid options", function () {
            const instance = new Pattern(document.createElement("div"));
            const options = instance._validateOptions([
                { selector: "#valid", add: "purple" },
                {},
            ]);
            expect(options.length).toBe(1);
            expect(options[0]).toEqual({
                selector: "#valid",
                add: "purple",
            });
        });
    });

    describe("_update", function () {
        it("Remove basic class", function () {
            document.body.innerHTML = `
                <div class="on"></div>
            `;
            const instance = new Pattern(document.createElement("div"));
            instance._update("body div", "on");
            expect(document.querySelector("body div").classList.contains("on")).toBe(
                false
            );
        });

        it("Remove wildcard postfix class", function () {
            document.body.innerHTML = `
                <div class="icon-small"></div>
            `;
            const instance = new Pattern(document.createElement("div"));
            instance._update("body div", "icon-*");
            expect(document.querySelector("body div").getAttribute("class")).toBeFalsy();
        });

        it("Add class", function () {
            document.body.innerHTML = "<div></div>";
            const instance = new Pattern(document.createElement("div"));
            instance._update("body div", null, "icon-alert");
            expect(
                document.querySelector("body div").classList.contains("icon-alert")
            ).toBe(true);
        });

        it("Send pat-update event", function () {
            document.body.innerHTML = "<div></div>";
            const target = document.querySelector("body div");
            const instance = new Pattern(document.createElement("div"));
            const spy_trigger = jest.spyOn($.fn, "trigger");
            instance._update("body div", null, "icon-alert");
            expect(target.classList.contains("icon-alert")).toBe(true);
            expect(spy_trigger).toHaveBeenCalledWith("pat-update", {
                pattern: "switch",
                action: "attribute-changed",
                dom: target,
            });
        });
    });

    describe("JavaScript API usage", function () {
        it("Specify defaults via API", async function () {
            document.body.innerHTML = `
                <button>Click me</button>
            `;
            const el = document.querySelector("button");
            const instance = new Pattern(el, { selector: "#target", add: "pink" });
            await events.await_pattern_init(instance);
            expect(el["pattern-switch"]).toBe(instance);
            expect(instance.options).toEqual([
                { store: "none", selector: "#target", add: "pink" },
            ]);
        });

        it("Invalid defaults via API", async function () {
            document.body.innerHTML = `
                <button>Click me</button>
            `;
            const el = document.querySelector("button");
            const instance = new Pattern(el, { selector: "#target" });
            await events.await_pattern_init(instance);
            expect(instance.options).toEqual([]);
        });

        it("Parse defaults from DOM", async function () {
            document.body.innerHTML = `
                <button data-pat-switch="#target foo bar">Click me</button>
            `;
            const el = document.querySelector("button");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            expect(instance.options).toEqual([
                {
                    store: "none",
                    selector: "#target",
                    remove: "foo",
                    add: "bar",
                },
            ]);
        });

        it("Setup click event handler", async function () {
            document.body.innerHTML = `
                <button data-pat-switch="#target foo">Click me</button>
            `;
            const el = document.querySelector("button");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            const spy_go = jest.spyOn(instance, "_go").mockImplementation(() => {});
            el.click();
            expect(spy_go).toHaveBeenCalled();
        });

        it("Execute changes via 'execute' API", async function () {
            document.body.innerHTML = `
                <button data-pat-switch="#target foo">Click me</button>
                <div id="target" class="foo bar">ok</div>
            `;
            const el = document.querySelector("button");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            instance.execute();
            expect($("#target").hasClass("foo")).toBe(false);
            expect($("#target").hasClass("bar")).toBe(true);
        });

        it("Destroy all hooks", async function () {
            document.body.innerHTML = `
                <button data-pat-switch="#target foo">Click me</button>
                <div id="target" class="foo bar">ok</div>
            `;
            const el = document.querySelector("button");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            instance.destroy();
            expect(el["pattern-switch"]).toBeUndefined();
            el.click();
            expect($("#target").hasClass("foo")).toBe(true);
            expect($("#target").hasClass("bar")).toBe(true);
        });
    });

    describe("State storage", function () {
        it("Restores the stored state on initialization.", async function () {
            const markup = `
                <button
                    class="pat-switch"
                    data-pat-switch="selector: #target; remove: foo; add: bar; store: local"
                >Click me</button>
                <div id="target" class="foo"></div>
            `;
            document.body.innerHTML = markup;
            let instance = new Pattern(document.querySelector("button"));
            await events.await_pattern_init(instance);
            document.querySelector("button").click();
            expect(document.querySelector("#target").className).toBe("bar");

            // Simulate a page reload.
            document.body.innerHTML = markup;
            instance = new Pattern(document.querySelector("button"));
            await events.await_pattern_init(instance);
            expect(document.querySelector("#target").className).toBe("bar");
        });
    });
});
