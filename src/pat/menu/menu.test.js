import Pattern from "./menu";
import events from "../../core/events";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

const mouseover = (el) => {
    el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
};
const mouseout = (el) => {
    el.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
};

describe("pat-menu", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        jest.useRealTimers();
    });

    describe("init tests", function () {
        it("adds class closed on init", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu">
                    <li>First Item</li>
                    <li>Second Item</li>
                    <li>Third Item</li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            for (const it of el.children) {
                expect(it.classList.contains("closed")).toBe(true);
            }
        });

        it("uses the nav-item-selector option", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu" data-pat-menu="nav-item-selector: .item">
                    <li class="item">First Item</li>
                    <li>Second Item</li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const [li1, li2] = el.children;
            expect(li1.classList.contains("closed")).toBe(true);
            expect(li2.classList.contains("closed")).toBe(false);
        });
    });

    describe("opening and closing", function () {
        it("opens the hovered item and closes the open siblings", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu">
                    <li><a href="#">First Item</a></li>
                    <li>Second Item</li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const [li1, li2] = el.children;

            // Hovering over a child element opens the menu item.
            mouseover(li1.querySelector("a"));
            expect(li1.classList.contains("open")).toBe(true);
            expect(li1.classList.contains("closed")).toBe(false);
            expect(li1.querySelector("a").classList.contains("open")).toBe(false);

            mouseover(li2);
            expect(li1.classList.contains("open")).toBe(false);
            expect(li1.classList.contains("closed")).toBe(true);
            expect(li2.classList.contains("open")).toBe(true);
        });

        it("keeps the parent item open when switching between sub items", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu">
                    <li class="parent">
                        First Item
                        <ul>
                            <li class="sub1">Sub 1</li>
                            <li class="sub2">Sub 2</li>
                        </ul>
                    </li>
                    <li>Second Item</li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const parent = el.querySelector(".parent");
            const sub1 = el.querySelector(".sub1");
            const sub2 = el.querySelector(".sub2");

            mouseover(sub1);
            expect(parent.classList.contains("open")).toBe(true);
            expect(sub1.classList.contains("open")).toBe(true);

            mouseover(sub2);
            expect(parent.classList.contains("open")).toBe(true);
            expect(sub1.classList.contains("open")).toBe(false);
            expect(sub2.classList.contains("open")).toBe(true);
        });

        it("closes the item and its sub items after leaving it", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu">
                    <li class="parent">
                        First Item
                        <ul>
                            <li class="sub1">Sub 1</li>
                        </ul>
                    </li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const parent = el.querySelector(".parent");
            const sub1 = el.querySelector(".sub1");

            jest.useFakeTimers();
            mouseover(sub1);
            mouseout(sub1);
            jest.advanceTimersByTime(999);
            expect(parent.classList.contains("open")).toBe(true);
            expect(sub1.classList.contains("open")).toBe(true);

            jest.advanceTimersByTime(1);
            expect(parent.classList.contains("closed")).toBe(true);
            expect(sub1.classList.contains("closed")).toBe(true);
        });

        it("does not close the item when entering it again", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu">
                    <li>First Item</li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const li = el.querySelector("li");

            jest.useFakeTimers();
            mouseover(li);
            mouseout(li);
            jest.advanceTimersByTime(500);
            mouseover(li);
            jest.advanceTimersByTime(1000);
            expect(li.classList.contains("open")).toBe(true);
        });
    });

    describe("destroy", function () {
        it("removes the event handlers and the pending timer", async function () {
            document.body.innerHTML = `
                <ul class="pat-menu">
                    <li>First Item</li>
                    <li>Second Item</li>
                </ul>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            const [li1, li2] = el.children;

            mouseover(li1);
            mouseout(li1);
            expect(instance.timer).not.toBe(null);

            instance.destroy();
            expect(el["pattern-menu"]).toBeUndefined();
            expect(instance.timer).toBe(null);

            mouseover(li2);
            expect(li2.classList.contains("open")).toBe(false);
        });

        it("is destroyed when removed from the DOM", async function () {
            document.body.innerHTML = `
                <div>
                    <ul class="pat-menu">
                        <li>First Item</li>
                    </ul>
                </div>
            `;
            const el = document.querySelector(".pat-menu");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);

            el.remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);
        });
    });
});
