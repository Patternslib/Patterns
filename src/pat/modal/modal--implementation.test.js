import $ from "jquery";
import events from "../../core/events";
import Pattern from "./modal--implementation";
import registry from "../../core/registry";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-modal", function () {
    let deferred;

    const answer = function (html) {
        deferred.resolve(html, "ok", { responseText: html });
    };

    beforeEach(function () {
        deferred = new $.Deferred();
        document.body.innerHTML = `<div id="lab"></div>`;
    });

    afterEach(function () {
        document.body.innerHTML = "";
        document.body.classList.remove("modal-active");
        jest.restoreAllMocks();
    });

    describe("1 - init", function () {
        it("1.1 - Modal with single element", async function () {
            $("#lab").html(
                [
                    '<div class="pat-modal" id="modal">',
                    "  <p>Modal content</p>",
                    "</div>",
                ].join("\n")
            );
            expect($("body").hasClass("modal-active")).toBeFalsy();
            var $modal = $("#modal");
            const instance = new Pattern($modal[0]);
            await events.await_pattern_init(instance);
            expect($modal.find(".header").length).toBeTruthy();
            expect($modal.find(".header").text()).toBe("Close");
            expect($modal.find(".header .close-panel").length).toBeTruthy();
            expect($modal.find(".panel-content").length).toBeTruthy();
            expect($modal.find(".panel-content").text()).toBe("Modal content");
            expect($("body").hasClass("modal-active")).toBeTruthy();
        });

        it("1.2 - Modal with header ", async function () {
            $("#lab").html(
                [
                    '<div class="pat-modal" id="modal">',
                    "  <h3>Modal header</h3>",
                    "  <p>Modal content</p>",
                    "</div>",
                ].join("\n")
            );
            expect($("body").hasClass("modal-active")).toBeFalsy();
            var $modal = $("#modal");
            const instance = new Pattern($modal[0]);
            await events.await_pattern_init(instance);
            expect($modal.find(".header").text()).toBe("Modal headerClose");
            expect($modal.find(".header .close-panel").length).toBeTruthy();
            expect($modal.find(".panel-content").text()).toBe("Modal content");
            expect($("body").hasClass("modal-active")).toBeTruthy();
        });

        it("1.3 - Modal with multiple content items ", async function () {
            $("#lab").html(
                [
                    '<div class="pat-modal" id="modal">',
                    "  <h3>Modal header</h3>",
                    "  <p>Modal content</p>",
                    "  <h4>Subheader</h4>",
                    "  <p>More content</p>",
                    "</div>",
                ].join("\n")
            );
            expect($("body").hasClass("modal-active")).toBeFalsy();
            var $modal = $("#modal");
            const instance = new Pattern($modal[0]);
            await events.await_pattern_init(instance);
            expect($modal.find(".header").text()).toBe("Modal headerClose");
            expect($modal.find(".header .close-panel").length).toBeTruthy();
            expect($modal.find(".panel-content p").length).toBe(2);
            expect($modal.find(".panel-content h4").length).toBe(1);
            expect($("body").hasClass("modal-active")).toBeTruthy();
        });

        it("1.4 - Modal with a form that has the pat-modal CSS class", async function () {
            var $modal, // main modal container
                $modalLink; // link that triggers the modal

            $("#lab")[0].innerHTML = `
                <a id="modalLink"
                   class="pat-modal"
                   href="some-page-with-modal.html">
                    Open a modal containing a form with pat-modal CSS class.
                </a>
            `;

            $modalLink = $("#modalLink");
            const instance = new Pattern($modalLink[0]);
            await events.await_pattern_init(instance);

            // najprej #modalLink ne obstaja
            $modal = $("div#pat-modal");
            expect($modal.length).toBe(0);

            $modalLink.click(); // trigger panel loading
            utils.timeout(1); // wait a tick for async to settle.

            $modal = $("div#pat-modal");
            expect($modal.length).toBeGreaterThan(0);
        });

        it("1.5 - Modal with single element that specifies a custom close button string", async function () {
            $("#lab").html(
                [
                    '<div class="pat-modal" id="modal" data-pat-modal="close-text: Shutdown">',
                    "  <p>Modal content</p>",
                    "</div>",
                ].join("\n")
            );
            expect($("body").hasClass("modal-active")).toBeFalsy();
            var $modal = $("#modal");
            const instance = new Pattern($modal[0]);
            await events.await_pattern_init(instance);
            expect($modal.find(".header").length).toBeTruthy();
            expect($modal.find(".header").text()).toBe("Shutdown");
            expect($modal.find(".header .close-panel").length).toBeTruthy();
            expect($("body").hasClass("modal-active")).toBeTruthy();
        });

        it("1.6 - Dispatch pat-modal-ready with a div-modal.", async function () {
            document.body.innerHTML = `
                <div class="pat-modal" id="modal">
                  <p>Modal content</p>
                </div>
            `;

            const callback = jest.fn();
            const modal_el = document.querySelector(".pat-modal");
            modal_el.addEventListener("pat-modal-ready", callback);
            const instance = new Pattern(modal_el);
            await events.await_pattern_init(instance);

            // Opened immediately
            expect(callback).toHaveBeenCalledTimes(1);
        });

        it("1.7 - Dispatch pat-modal-ready with a inject-modal.", async function () {
            jest.spyOn($, "ajax").mockImplementation(() => deferred);
            document.body.innerHTML = `
                <a
                    class="pat-modal"
                    href="test.html">Open modal</a>
            `;

            const callback = jest.fn();
            document.body.addEventListener("pat-modal-ready", callback);
            const modal_el = document.querySelector(".pat-modal");
            const instance = new Pattern(modal_el);
            await events.await_pattern_init(instance);

            expect(callback).not.toHaveBeenCalled();

            answer(`<html><body><div></div></body></html>`);
            modal_el.click();
            await utils.timeout(1); // wait a tick for async to settle.
            await utils.timeout(1); // wait a tick for the injected modal to initialize.
            expect(callback).toHaveBeenCalledTimes(1);
        });

        it("1.8 - Submit form, do injection and close overlay.", async function () {
            await import("../inject/inject");

            jest.spyOn($, "ajax").mockImplementation(() => deferred);
            answer(
                `<html><body><div id="source">hello.</div><div id="source2">there</div></body></html>`
            );

            document.body.innerHTML = `
              <div class="pat-modal">
                <form
                    class="pat-inject"
                    action="test.html"
                    data-pat-inject="source: #source; target: #target && source: #source2; target: #target2">
                  <button type="submit" class="close-panel">submit</button>
                </form>
              </div>
              <div id="target">
              </div>
              <div id="target2">
              </div>
            `;
            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            document.querySelector("button.close-panel[type=submit]").click();
            await utils.timeout(1); // close-button is async - wait for it.
            await utils.timeout(1); // wait a tick for pat-inject to settle.
            await utils.timeout(1); // wait a tick for pat-modal destroy to settle.

            expect(document.querySelector(".pat-modal")).toBe(null);
            expect(document.querySelector("#target").textContent).toBe("hello.");
            expect(document.querySelector("#target2").textContent).toBe("there");
        });

        it("1.9 - Submit form, do injection and close overlay with multiple forms.", async function () {
            await import("../inject/inject");

            jest.spyOn($, "ajax").mockImplementation(() => deferred);
            answer(
                `<html><body><div id="source">hello.</div><div id="source2">there</div></body></html>`
            );

            document.body.innerHTML = `
              <div class="pat-modal">
                <form
                    class="form1 pat-inject"
                    action="test.html"
                    data-pat-inject="source: #source; target: #target">
                  <button type="submit" class="close-panel">submit</button>
                </form>
                <form
                    class="form2 pat-inject"
                    action="test.html"
                    data-pat-inject="source: #source; target: #target">
                  <button type="submit" class="close-panel">submit</button>
                </form>
              </div>
              <div id="target">
              </div>
            `;
            registry.scan(document.body);
            await utils.timeout(1); // wait a tick for async to settle.

            document.querySelector(".form2 button.close-panel[type=submit]").click();
            await utils.timeout(1); // close-button is async - wait for it.
            await utils.timeout(1); // wait a tick for pat-inject to settle.
            await utils.timeout(1); // wait a tick for pat-modal destroy to settle.

            expect(document.querySelector(".pat-modal")).toBe(null);
            expect(document.querySelector("#target").textContent).toBe("hello.");
        });

        it("1.10 - Ensure close callback isn't called multiple times.", async function () {
            document.body.innerHTML = `
              <div id="pat-modal" class="pat-modal">
                <button id="close-modal" class="close-panel">close</button>
              </div>
            `;

            const instance = new Pattern(document.querySelector(".pat-modal"));
            await events.await_pattern_init(instance);
            registry.scan(document.body); // Also need to instantiate close-panel
            await utils.timeout(1); // wait a tick for async to settle.

            const spy_close = jest.spyOn(instance, "close");

            // The handlers were already registered with instantiating the
            // pattern above. Call init again for new instantiation.
            await instance.init();

            document.querySelector("#close-modal").click();
            await utils.timeout(1); // close-button is async - wait for it.
            await utils.timeout(1); // wait a tick for pat-modal close to settle.

            expect(spy_close).toHaveBeenCalledTimes(1);
        });

        it("1.11 - Ensure destroy callback isn't called multiple times with forms and injection.", async function () {
            const markup = `
              <div id="pat-modal" class="pat-modal">
                <form action="." class="pat-inject" data-pat-inject="source: body; target: body">
                  <button id="close-modal" class="close-panel" type="submit">close</button>
                </form>
              </div>
            `;

            // Set up inject mocks
            const pattern_inject = (await import("../inject/inject")).default;
            jest.spyOn($, "ajax").mockImplementation(() => deferred);
            answer("<html><body><p>OK</p></body></html>"); // empties body

            document.body.innerHTML = markup;

            pattern_inject.init($(".pat-inject"));
            const instance = new Pattern(document.querySelector(".pat-modal"));
            await events.await_pattern_init(instance);
            registry.scan(document.body); // Also need to instantiate close-panel
            await utils.timeout(1); // wait a tick for async to settle.
            expect(document.body.classList.contains("modal-active")).toBe(true);

            const spy_destroy = jest.spyOn(instance, "destroy");

            // The handlers were already registered with instantiating the
            // pattern above. Call init again for new instantiation.
            await instance.init();

            document.querySelector("#close-modal").click();
            await utils.timeout(1); // close-button is async - wait for it.
            await utils.timeout(1); // wait a tick for pat-inject to settle.

            // The injection replaced the modal, which destroyed it and
            // closed the modal.
            expect(spy_destroy).toHaveBeenCalled();
            expect(instance.destroyed).toBe(true);
            expect(document.body.classList.contains("modal-active")).toBe(false);
            const destroy_calls = spy_destroy.mock.calls.length;

            // re-attach and re-initialize. Event handler should only be active once.
            document.body.innerHTML = markup;
            pattern_inject.init($(".pat-inject"));
            const instance2 = new Pattern(document.querySelector(".pat-modal"));
            await events.await_pattern_init(instance2);
            registry.scan(document.body); // Also need to instantiate close-panel
            await utils.timeout(1); // wait a tick for async to settle.
            document.querySelector("#close-modal").click();
            await utils.timeout(1); // close-button is async - wait for it.
            await utils.timeout(1); // wait a tick for pat-inject to settle.
            // Previous mocks still active.
            // Handlers of the first instance are not executed anymore.
            expect(spy_destroy).toHaveBeenCalledTimes(destroy_calls);
            expect(instance2.destroyed).toBe(true);
        });
    });

    it("2.1 - Allow to open a modal in a modal", async function () {
        document.body.innerHTML = `
            <a class="pat-modal"
                href="#modal-source"
            >open modal 1</a>
            <template id="modal-source">
              <a class="pat-modal"
                  href="#modal-modal-source"
                  data-pat-modal="
                    target: #pat-modal::element;
                  "
              >Open another modal</a>
            </template>
            <template id="modal-modal-source">
              <div class="pat-modal" id="pat-modal">
                modal in modal.
              </div>
            </template>
        `;
        const el = document.querySelector(".pat-modal");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        el.click();
        await utils.timeout(1); // wait a tick for async to settle.
        await utils.timeout(1); // wait a tick for async to settle.

        expect(document.querySelectorAll("#pat-modal").length).toBe(1);

        const trigger_sub = document.querySelector("#pat-modal .pat-modal");
        expect(trigger_sub).toBeTruthy();
        await utils.timeout(1); // wait a tick for pat-inject on the sub-trigger to initialize.

        trigger_sub.click();
        await utils.timeout(1); // wait a tick for async to settle.
        expect(document.querySelectorAll("#pat-modal").length).toBe(1);
        expect(document.querySelector("#pat-modal").textContent).toMatch(
            /modal in modal\./
        );
    });

    it("2.2 - Allow to open a modal in a modal via ajax", async function () {
        document.body.innerHTML = `
            <a class="pat-modal"
                href="#modal-source"
            >open modal 1</a>
            <template id="modal-source">
              <a class="pat-modal"
                  href="./modal.html"
                  data-pat-modal="
                    source: #pat-modal::element;
                    target: #pat-modal::element;
                  "
              >Open another modal</a>
            </template>
        `;

        jest.spyOn($, "ajax").mockImplementation(() => deferred);
        answer(`
          <html>
            <body>
              <main>
                <div class="pat-modal" id="pat-modal">
                  modal in modal.
                </div>
              </main>
            </body>
          </html>
        `);

        const el = document.querySelector(".pat-modal");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        el.click();
        await utils.timeout(1); // wait a tick for async to settle.
        await utils.timeout(1); // wait a tick for async to settle.

        expect(document.querySelectorAll("#pat-modal").length).toBe(1);

        const trigger_sub = document.querySelector("#pat-modal .pat-modal");
        expect(trigger_sub).toBeTruthy();
        await utils.timeout(1); // wait a tick for pat-inject on the sub-trigger to initialize.

        trigger_sub.click();
        await utils.timeout(1); // wait a tick for async to settle.

        expect(document.querySelectorAll("#pat-modal").length).toBe(1);
        expect(document.querySelector("#pat-modal").textContent).toMatch(
            /modal in modal\./
        );
    });

    describe("3 - closing and destroy", function () {
        it("3.1 - Closes the modal on Escape.", async function () {
            document.body.innerHTML = `
                <div class="pat-modal"><p>Modal content</p></div>
            `;
            const el = document.querySelector(".pat-modal");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            expect(document.body.classList.contains("modal-active")).toBe(true);

            document.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape" }));
            await utils.timeout(1); // close is async - wait for it.

            expect(document.querySelector(".pat-modal")).toBe(null);
            expect(document.body.classList.contains("modal-active")).toBe(false);
            expect(instance.destroyed).toBe(true);
        });

        it("3.2 - Closes the modal when clicking outside, but not inside.", async function () {
            document.body.innerHTML = `
                <div class="outside">outside</div>
                <div class="pat-modal" data-pat-modal="closing: outside">
                    <p class="inside">Modal content</p>
                </div>
            `;
            const el = document.querySelector(".pat-modal");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            const spy_close = jest.spyOn(instance, "close");

            document.querySelector(".inside").click();
            await utils.timeout(1);
            expect(spy_close).not.toHaveBeenCalled();
            expect(document.querySelector(".pat-modal")).toBeTruthy();

            document.querySelector(".outside").click();
            await utils.timeout(1);
            expect(spy_close).toHaveBeenCalledTimes(1);
            expect(document.querySelector(".pat-modal")).toBe(null);
        });

        it("3.3 - Does not close on outside clicks without the outside closing option.", async function () {
            document.body.innerHTML = `
                <div class="outside">outside</div>
                <div class="pat-modal"><p>Modal content</p></div>
            `;
            const el = document.querySelector(".pat-modal");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            const spy_close = jest.spyOn(instance, "close");

            document.querySelector(".outside").click();
            await utils.timeout(1);
            expect(spy_close).not.toHaveBeenCalled();
            expect(document.querySelector(".pat-modal")).toBeTruthy();
        });

        it("3.4 - Closes the modal via close-panel.", async function () {
            document.body.innerHTML = `
                <div class="pat-modal"><p>Modal content</p></div>
            `;
            const el = document.querySelector(".pat-modal");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            await utils.timeout(1); // wait for close-panel to initialize.

            el.querySelector(".header .close-panel").click();
            await utils.timeout(1); // close-panel is async - wait for it.
            await utils.timeout(1); // close is async - wait for it.

            expect(document.querySelector(".pat-modal")).toBe(null);
            expect(document.body.classList.contains("modal-active")).toBe(false);
            expect(instance.destroyed).toBe(true);
        });

        it("3.5 - Removes the global event listeners when removed from the DOM.", async function () {
            document.body.innerHTML = `
                <div class="pat-modal" data-pat-modal="closing: outside">
                    <p>Modal content</p>
                </div>
            `;
            const el = document.querySelector(".pat-modal");
            const instance = new Pattern(el);
            await events.await_pattern_init(instance);
            const spy_close = jest.spyOn(instance, "close");
            const spy_resize = jest.spyOn(instance, "resize");

            const ns = instance.jquery_namespace;
            const has_jquery_listeners = () =>
                Object.values($._data(document, "events") || {})
                    .flat()
                    .some((handler) => handler.namespace === ns);
            expect(has_jquery_listeners()).toBe(true);

            el.remove();
            await utils.timeout(1); // destroy is async - wait for it.
            expect(instance.destroyed).toBe(true);
            expect(document.body.classList.contains("modal-active")).toBe(false);
            expect(has_jquery_listeners()).toBe(false);

            document.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape" }));
            document.body.click();
            window.dispatchEvent(new Event("resize"));
            await utils.timeout(500); // wait for the debounced resize.

            expect(spy_close).not.toHaveBeenCalled();
            expect(spy_resize).not.toHaveBeenCalled();
        });

        it("3.6 - Does not remove the listeners of other modals on destroy.", async function () {
            document.body.innerHTML = `
                <div class="pat-modal modal1"><p>Modal 1</p></div>
                <div class="pat-modal modal2"><p>Modal 2</p></div>
            `;
            const el1 = document.querySelector(".modal1");
            const el2 = document.querySelector(".modal2");
            const instance1 = new Pattern(el1);
            const instance2 = new Pattern(el2);
            await events.await_pattern_init(instance1);
            await events.await_pattern_init(instance2);
            const spy_close2 = jest.spyOn(instance2, "close");

            el1.remove();
            await utils.timeout(1); // destroy is async - wait for it.
            expect(instance1.destroyed).toBe(true);
            expect(instance2.destroyed).toBe(false);

            document.dispatchEvent(new KeyboardEvent("keyup", { key: "Escape" }));
            expect(spy_close2).toHaveBeenCalledTimes(1);
        });
    });
});
