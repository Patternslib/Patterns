import $ from "jquery";
import events from "../../core/events";
import inject from "../inject/inject";
import Pattern from "./expandable-tree";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-expandable-tree", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        jest.restoreAllMocks();
    });

    it("1 - Adds toggles to folders and closes them by default.", async function () {
        document.body.innerHTML = `
            <ul class="pat-expandable">
                <li class="folder f1">
                    one
                    <ul><li>one.one</li></ul>
                </li>
                <li class="folder f2 open">
                    two
                    <ul><li>two.one</li></ul>
                </li>
                <li class="folder f3">three</li>
                <li class="folder f4" data-pat-expandable="load-content: tree.html#sub">four</li>
            </ul>
        `;
        const pattern_el = document.querySelector(".pat-expandable");
        const f2 = pattern_el.querySelector(".f2");

        let folder_open_target = null;
        $(f2).on("patterns-folder-open", (e) => {
            folder_open_target = e.target;
        });

        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        const f1 = pattern_el.querySelector(".f1");
        const f3 = pattern_el.querySelector(".f3");
        const f4 = pattern_el.querySelector(".f4");

        // Folders with a list get a toggle.
        expect(f1.firstElementChild.matches("span.toggle")).toBe(true);
        expect(f2.firstElementChild.matches("span.toggle")).toBe(true);
        expect(f3.querySelector("span.toggle")).toBeFalsy();
        // Folders with content to load get a list and a toggle.
        expect(f4.querySelector("ul")).toBeTruthy();
        expect(f4.firstElementChild.matches("span.toggle")).toBe(true);

        expect(f1.classList.contains("closed")).toBe(true);
        expect(f2.classList.contains("open")).toBe(true);
        expect(f2.classList.contains("closed")).toBe(false);
        expect(f4.classList.contains("closed")).toBe(true);

        expect(folder_open_target).toBe(f2);
    });

    it("2 - Toggles folders on click.", async function () {
        document.body.innerHTML = `
            <ul class="pat-expandable">
                <li class="folder">
                    one
                    <ul><li>one.one</li></ul>
                </li>
            </ul>
        `;
        const spy_execute = jest.spyOn(inject, "execute").mockImplementation(() => {});
        const pattern_el = document.querySelector(".pat-expandable");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        const folder = pattern_el.querySelector(".folder");
        const toggle = folder.querySelector(".toggle");

        toggle.click();
        expect(folder.classList.contains("open")).toBe(true);
        expect(folder.classList.contains("closed")).toBe(false);

        toggle.click();
        expect(folder.classList.contains("open")).toBe(false);
        expect(folder.classList.contains("closed")).toBe(true);

        // No content is loaded for folders without data-pat-expandable.
        expect(spy_execute).not.toHaveBeenCalled();
    });

    it("3 - Loads the content when opening a folder.", async function () {
        document.body.innerHTML = `
            <ul class="pat-expandable">
                <li class="folder" data-pat-expandable="load-content: tree.html#sub">
                    one
                </li>
            </ul>
        `;
        const spy_execute = jest.spyOn(inject, "execute").mockImplementation(() => {});
        const pattern_el = document.querySelector(".pat-expandable");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        const folder = pattern_el.querySelector(".folder");
        folder.querySelector(".toggle").click();

        expect(spy_execute).toHaveBeenCalledTimes(1);
        const [cfgs, $folder] = spy_execute.mock.calls[0];
        expect($folder[0]).toBe(folder);
        expect(cfgs.length).toBe(1);
        expect(cfgs[0].url).toBe("tree.html");
        expect(cfgs[0].source).toBe("#sub");
        expect(cfgs[0].$target[0]).toBe(folder.querySelector("ul"));
        expect(cfgs[0].dataType).toBe("html");

        // Closing does not load the content.
        folder.querySelector(".toggle").click();
        expect(spy_execute).toHaveBeenCalledTimes(1);
    });

    it("4 - Loads the whole body if no source id is given.", async function () {
        document.body.innerHTML = `
            <ul class="pat-expandable">
                <li class="folder" data-pat-expandable="load-content: tree.html">
                    one
                </li>
            </ul>
        `;
        const spy_execute = jest.spyOn(inject, "execute").mockImplementation(() => {});
        const pattern_el = document.querySelector(".pat-expandable");
        const instance = new Pattern(pattern_el);
        await events.await_pattern_init(instance);

        pattern_el.querySelector(".toggle").click();

        const [cfgs] = spy_execute.mock.calls[0];
        expect(cfgs[0].url).toBe("tree.html");
        expect(cfgs[0].source).toBe("body");
    });

    describe("5 - Destroy", function () {
        it("5.1 - removes the event listeners.", async function () {
            document.body.innerHTML = `
                <ul class="pat-expandable">
                    <li class="folder">
                        one
                        <ul><li>one.one</li></ul>
                    </li>
                </ul>
            `;
            const pattern_el = document.querySelector(".pat-expandable");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            instance.destroy();
            expect(pattern_el["pattern-expandable"]).toBeUndefined();

            const folder = pattern_el.querySelector(".folder");
            folder.querySelector(".toggle").click();
            expect(folder.classList.contains("closed")).toBe(true);
            expect(folder.classList.contains("open")).toBe(false);
        });

        it("5.2 - is destroyed when the element is removed from the DOM.", async function () {
            document.body.innerHTML = `
                <ul class="pat-expandable"></ul>
            `;
            const pattern_el = document.querySelector(".pat-expandable");
            const instance = new Pattern(pattern_el);
            await events.await_pattern_init(instance);

            pattern_el.remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);
        });
    });
});
