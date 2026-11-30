import $ from "jquery";
import "./autofocus";
import events from "../../core/events";
import registry from "../../core/registry";
import utils from "../../core/utils";
import { jest } from "@jest/globals";

describe("pat-autofocus", function () {
    it("1 - Focus the first element.", async () => {
        document.body.innerHTML = `
            <input name="i1" type="text" class="pat-autofocus"/>
            <input name="i2" type="text" class="pat-autofocus"/>
            <input name="i3" type="text" class="pat-autofocus"/>
        `;
        registry.scan(document.body);
        await utils.timeout(1); // Wait for async pattern initialization.
        await utils.timeout(100); // Wait for autofocus timeout.

        const should_be_active = document.querySelector("input[name=i1]");
        expect(document.activeElement).toBe(should_be_active);
    });

    it("2 - Focus the first empty element, if available.", async () => {
        document.body.innerHTML = `
            <input name="i1" type="text" class="pat-autofocus" value="okay"/>
            <input name="i2" type="text" class="pat-autofocus"/>
            <input name="i3" type="text" class="pat-autofocus"/>
        `;
        registry.scan(document.body);
        await utils.timeout(1); // Wait for async pattern initialization.
        await utils.timeout(100); // Wait for autofocus timeout.

        const should_be_active = document.querySelector("input[name=i2]");
        expect(document.activeElement).toBe(should_be_active);
    });

    it("3 - Don't focus hidden elements.", async () => {
        document.body.innerHTML = `
            <input name="i1" type="text" class="pat-autofocus" value="okay"/>
            <input name="i2" type="text" class="pat-autofocus" hidden/>
            <input name="i3" type="text" class="pat-autofocus"/>
        `;
        registry.scan(document.body);
        await utils.timeout(1); // Wait for async pattern initialization.
        await utils.timeout(100); // Wait for autofocus timeout.

        const should_be_active = document.querySelector("input[name=i3]");
        expect(document.activeElement).toBe(should_be_active);
    });

    it("3.1 - Don't steal the focus if it was moved before the autofocus timeout.", async () => {
        document.body.innerHTML = `
            <input name="i1" type="text" class="pat-autofocus"/>
            <input name="i2" type="text"/>
        `;
        registry.scan(document.body);
        await utils.timeout(1); // Wait for async pattern initialization.

        // The user focuses another input before the autofocus timeout.
        const i2 = document.querySelector("input[name=i2]");
        i2.focus();

        await utils.timeout(100); // Wait for autofocus timeout.

        expect(document.activeElement).toBe(i2);
    });

    it("3.2 - Don't focus if a value was entered before the autofocus timeout.", async () => {
        document.body.innerHTML = `
            <input name="i1" type="text" class="pat-autofocus"/>
            <input name="i2" type="text"/>
        `;
        registry.scan(document.body);
        await utils.timeout(1); // Wait for async pattern initialization.

        // A value is set, e.g. by the browser's password manager.
        document.querySelector("input[name=i1]").value = "okay";

        await utils.timeout(100); // Wait for autofocus timeout.

        expect(document.activeElement).toBe(document.body);
    });

    describe("pat-update and pat-inject support", function () {
        it("4.1 - Re-focus on pat-update.", async () => {
            document.body.innerHTML = `
                <div id="c1">
                    <input name="i1" type="text" class="pat-autofocus"/>
                </div>
                <div id="c2">
                    <input name="i2" type="text" class="pat-autofocus" hidden/>
                </div>
            `;
            registry.scan(document.body);
            await utils.timeout(1); // Wait for async pattern initialization.
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i1]")
            );

            document.querySelector("input[name=i2]").removeAttribute("hidden");
            $(document).trigger("pat-update", { dom: document.querySelector("#c2") });
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i2]")
            );
        });

        it("4.2 - Re-focus on pat-update / collapsible.", async () => {
            await import("../collapsible/collapsible");

            document.body.innerHTML = `
                <input name="i1" type="text" class="pat-autofocus"/>
                <div class="pat-collapsible closed"
                     data-pat-collapsible="transition: none">
                    <h4>Open collapsible.</h4>
                    <input name="i2" class="pat-autofocus" />
                </div>
            `;
            registry.scan(document.body);
            await utils.timeout(1); // Wait for async pattern initialization.
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i1]")
            );

            document.querySelector(".pat-collapsible h4").click();
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i2]")
            );
        });

        it("4.3 - Re-focus on pat-inject.", async () => {
            await import("../inject/inject");

            document.body.innerHTML = `
                <input name="i1" type="text" class="pat-autofocus"/>
                <a href="#autofocus-demo-input"
                   class="pat-inject"
                   data-pat-inject="target: self::after">inject</a>
                <template id="autofocus-demo-input">
                    <input name="i2" class="pat-autofocus" />
                </template>
            `;
            registry.scan(document.body);
            await utils.timeout(1); // Wait for async pattern initialization.
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i1]")
            );

            const el_inject = document.querySelector("a.pat-inject");
            el_inject.click();
            await events.await_event(el_inject, "pat-inject-success");
            await utils.timeout(2); // Wait even more.
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i2]")
            );
        });
    });

    describe("5 - Destroy", function () {
        it("5.1 - Removing the element removes the pat-update handler.", async () => {
            document.body.innerHTML = `
                <div id="c1">
                    <input name="i1" type="text" class="pat-autofocus"/>
                </div>
                <input name="other" type="text"/>
            `;
            const input = document.querySelector("input[name=i1]");
            registry.scan(document.body);
            await utils.timeout(1); // Wait for async pattern initialization.
            await utils.timeout(100); // Wait for autofocus timeout.

            const instance = input["pattern-autofocus"];
            const spy_set_focus = jest.spyOn(instance, "set_focus");
            const handlers_before = $._data(document, "events")?.["pat-update"]?.length;

            document.querySelector("#c1").remove();
            await utils.timeout(1);
            expect(instance.destroyed).toBe(true);
            expect($._data(document, "events")?.["pat-update"]?.length || 0).toBe(
                handlers_before - 1
            );

            $(document).trigger("pat-update", { dom: document.body });
            expect(spy_set_focus).not.toHaveBeenCalled();
        });

        it("5.2 - Other instances keep their pat-update handler.", async () => {
            document.body.innerHTML = `
                <div id="c1">
                    <input name="i1" type="text" class="pat-autofocus"/>
                </div>
                <div id="c2">
                    <input name="i2" type="text" class="pat-autofocus" hidden/>
                </div>
            `;
            registry.scan(document.body);
            await utils.timeout(1); // Wait for async pattern initialization.
            await utils.timeout(100); // Wait for autofocus timeout.

            document.querySelector("#c1").remove();
            await utils.timeout(1);

            document.querySelector("input[name=i2]").removeAttribute("hidden");
            $(document).trigger("pat-update", { dom: document.querySelector("#c2") });
            await utils.timeout(100); // Wait for autofocus timeout.

            expect(document.activeElement).toBe(
                document.querySelector("input[name=i2]")
            );
        });
    });
});
