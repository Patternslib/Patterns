import $ from "jquery";
import Pattern from "./selectbox";
import events from "../../core/events";
import utils from "../../core/utils";

const init_all = async (root) => {
    const instances = [...root.querySelectorAll(".pat-select")].map(
        (pattern_el) => new Pattern(pattern_el),
    );
    for (const instance of instances) {
        await events.await_pattern_init(instance);
    }
    return instances;
};

describe("pat selectbox tests", () => {
    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("works as indented.", async () => {
        const el = document.body;
        el.innerHTML = `
          <form>
            <select class="pat-select sel1">
              <option value="a" selected>A</option>
              <option value="b">B</option>
            </select>

            <label>
            <select class="pat-select sel2">
              <option value="c" selected>C</option>
              <option value="d">D</option>
            </select>
            </label>

            <label class="pat-select">
              <select class="sel3">
                <option value="e" selected>E</option>
                <option value="f">F</option>
              </select>
            </label>

            <input type="reset"/>
          </form>
        `;

        await init_all(el);

        const sel1 = el.querySelector(".sel1");
        const sel2 = el.querySelector(".sel2");
        const sel3 = el.querySelector(".sel3");

        expect(sel1.parentNode.tagName).toBe("SPAN");
        expect(sel2.parentNode.tagName).toBe("LABEL");
        expect(sel3.parentNode.tagName).toBe("LABEL");

        expect(sel1.parentNode.getAttribute("data-option")).toBe("A");
        expect(sel1.parentNode.getAttribute("data-option-value")).toBe("a");

        expect(sel2.parentNode.getAttribute("data-option")).toBe("C");
        expect(sel2.parentNode.getAttribute("data-option-value")).toBe("c");

        expect(sel3.parentNode.getAttribute("data-option")).toBe("E");
        expect(sel3.parentNode.getAttribute("data-option-value")).toBe("e");

        sel1.options["1"].selected = true;
        sel1.dispatchEvent(new Event("change"));
        sel2.options["1"].selected = true;
        sel2.dispatchEvent(new Event("change"));
        sel3.options["1"].selected = true;
        sel3.dispatchEvent(new Event("change"));

        expect(sel1.parentNode.getAttribute("data-option")).toBe("B");
        expect(sel1.parentNode.getAttribute("data-option-value")).toBe("b");

        expect(sel2.parentNode.getAttribute("data-option")).toBe("D");
        expect(sel2.parentNode.getAttribute("data-option-value")).toBe("d");

        expect(sel3.parentNode.getAttribute("data-option")).toBe("F");
        expect(sel3.parentNode.getAttribute("data-option-value")).toBe("f");

        const form = el.querySelector("form");
        form.reset();
        await utils.timeout(200); // wait for (timeout in pattern)*3 + a bit

        expect(sel1.parentNode.getAttribute("data-option")).toBe("A");
        expect(sel1.parentNode.getAttribute("data-option-value")).toBe("a");

        expect(sel2.parentNode.getAttribute("data-option")).toBe("C");
        expect(sel2.parentNode.getAttribute("data-option-value")).toBe("c");

        expect(sel3.parentNode.getAttribute("data-option")).toBe("E");
        expect(sel3.parentNode.getAttribute("data-option-value")).toBe("e");
    });

    it("updates on change events triggered by jQuery.", async () => {
        document.body.innerHTML = `
            <select class="pat-select">
              <option value="a" selected>A</option>
              <option value="b">B</option>
            </select>
        `;
        await init_all(document.body);
        const sel = document.querySelector("select");

        sel.value = "b";
        $(sel).trigger("change");

        expect(sel.parentNode.getAttribute("data-option")).toBe("B");
        expect(sel.parentNode.getAttribute("data-option-value")).toBe("b");
    });

    it("removes its event listeners on destroy.", async () => {
        document.body.innerHTML = `
          <form>
            <select class="pat-select">
              <option value="a" selected>A</option>
              <option value="b">B</option>
            </select>
          </form>
        `;
        const [instance] = await init_all(document.body);
        const sel = document.querySelector("select");
        expect(sel["pattern-selectbox"]).toBe(instance);

        instance.destroy();
        expect(instance.destroyed).toBe(true);
        expect(sel["pattern-selectbox"]).toBe(undefined);

        sel.value = "b";
        sel.dispatchEvent(new Event("change"));
        expect(sel.parentNode.getAttribute("data-option")).toBe("A");

        document.querySelector("form").reset();
        sel.value = "b";
        await utils.timeout(100);
        expect(sel.parentNode.getAttribute("data-option")).toBe("A");
    });

    it("cancels a pending reset update on destroy.", async () => {
        document.body.innerHTML = `
          <form>
            <select class="pat-select">
              <option value="a" selected>A</option>
              <option value="b">B</option>
            </select>
          </form>
        `;
        const [instance] = await init_all(document.body);
        const sel = document.querySelector("select");

        document.querySelector("form").reset();
        sel.value = "b";
        instance.destroy();
        await utils.timeout(100);
        expect(sel.parentNode.getAttribute("data-option")).toBe("A");
    });

    it("can be re-initialized after destroy.", async () => {
        document.body.innerHTML = `
          <form>
            <select class="pat-select">
              <option value="a" selected>A</option>
              <option value="b">B</option>
            </select>
          </form>
        `;
        const [instance] = await init_all(document.body);
        instance.destroy();

        const sel = document.querySelector("select");
        const instance_2 = new Pattern(sel);
        await events.await_pattern_init(instance_2);

        sel.value = "b";
        sel.dispatchEvent(new Event("change"));
        expect(sel.parentNode.getAttribute("data-option")).toBe("B");

        document.querySelector("form").reset();
        await utils.timeout(100);
        expect(sel.parentNode.getAttribute("data-option")).toBe("A");
    });
});
