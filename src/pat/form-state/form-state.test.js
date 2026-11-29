import $ from "jquery";
import Pattern from "./form-state";
import events from "../../core/events";

describe("pat-form-state", function () {
    afterEach(function () {
        document.body.innerHTML = "";
        document.body.classList.remove("modal-active");
    });

    const create = async () => {
        document.body.innerHTML = `
            <form class="pat-form-state">
                <input name="title" type="text" value="hello" />
                <button type="submit">save</button>
                <button type="reset">reset</button>
            </form>
        `;
        const el = document.querySelector("form");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        return { el, instance };
    };

    it("1 - Initializes in the reset state.", async function () {
        const { el } = await create();

        expect(el.classList.contains("modified")).toBe(false);
        expect(el.querySelector("[type=submit]").disabled).toBe(true);
        expect(el.querySelector("[type=reset]").disabled).toBe(true);
        expect(el.querySelector("[type=reset]").style.display).toBe("none");
        expect($(el).data("pat-ajax.state")).toEqual([
            { name: "title", value: "hello" },
        ]);
    });

    it("2 - Sets the modified state on input changes.", async function () {
        const { el } = await create();

        const input = el.querySelector("input");
        input.value = "there";
        input.dispatchEvent(new Event("input", { bubbles: true }));

        expect(el.classList.contains("modified")).toBe(true);
        expect(el.querySelector("[type=submit]").disabled).toBe(false);
    });

    it("3 - Sets the saved state after a successful submit.", async function () {
        const { el } = await create();

        const input = el.querySelector("input");
        input.value = "there";
        input.dispatchEvent(new Event("input", { bubbles: true }));

        const saved_callback = jest.fn();
        $(el).on("pat-form-state-saved", saved_callback);
        $(el).trigger("pat-ajax-success");

        expect(el.classList.contains("modified")).toBe(false);
        expect(el.classList.contains("saved")).toBe(true);
        expect(el.querySelector("time.last-saved")).toBeTruthy();
        expect(saved_callback).toHaveBeenCalledTimes(1);
        expect($(el).data("pat-ajax.state")).toEqual([
            { name: "title", value: "there" },
        ]);
        expect($(el).data("pat-ajax.previous-state")).toEqual([
            { name: "title", value: "hello" },
        ]);
    });

    it("4 - Shows an error modal after a failed submit.", async function () {
        const { el } = await create();

        const input = el.querySelector("input");
        input.value = "there";
        input.dispatchEvent(new Event("input", { bubbles: true }));

        $(el).trigger({
            type: "pat-ajax-error",
            jqxhr: { status: 500, statusText: "Internal Server Error" },
        });
        const modal = document.querySelector(".pat-modal");
        expect(modal).toBeTruthy();
        // pat-modal is loaded lazily. Wait for it to be initialized.
        await events.await_event(modal, "init.modal.patterns");
        expect(modal.textContent).toContain("500 Internal Server Error");
        expect(modal["pattern-modal"]).toBeTruthy();
    });

    it("5 - Removes the event handlers on destroy.", async function () {
        const { el, instance } = await create();

        instance.destroy();

        const input = el.querySelector("input");
        input.value = "there";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        expect(el.classList.contains("modified")).toBe(false);

        const saved_callback = jest.fn();
        $(el).on("pat-form-state-saved", saved_callback);
        $(el).trigger("pat-ajax-success");
        expect(saved_callback).not.toHaveBeenCalled();
    });
});
