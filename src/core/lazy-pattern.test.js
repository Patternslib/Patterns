import { BasePattern } from "./basepattern";
import create_lazy_pattern from "./lazy-pattern";
import events from "./events";
import registry from "./registry";

class RealPattern extends BasePattern {
    static name = "lazy-example";
    static trigger = ".pat-lazy-example";

    init() {
        this.el.textContent = "initialized";
    }
}

describe("core.lazy-pattern", function () {
    let load;
    let LazyPattern;

    beforeEach(function () {
        registry.clear();
        load = jest.fn(async () => ({ default: RealPattern }));
        LazyPattern = create_lazy_pattern({
            name: "lazy-example",
            trigger: ".pat-lazy-example",
            order: 500,
            load: load,
        });
    });

    afterEach(function () {
        registry.clear();
        document.body.innerHTML = "";
    });

    it("1 - provides the registry metadata.", function () {
        expect(LazyPattern.name).toBe("lazy-example");
        expect(LazyPattern.trigger).toBe(".pat-lazy-example");
        expect(LazyPattern.order).toBe(500);
        expect(LazyPattern.lazy).toBe(true);
    });

    it("2 - does not load the implementation before it is needed.", function () {
        registry.register(LazyPattern);
        registry.scan(document.body);
        expect(load).not.toHaveBeenCalled();
    });

    it("3 - resolves to an instance of the real pattern.", async function () {
        document.body.innerHTML = `<div class="pat-lazy-example"></div>`;
        const el = document.querySelector(".pat-lazy-example");

        const instance = await new LazyPattern(el);
        await events.await_pattern_init(instance);

        expect(instance).toBeInstanceOf(RealPattern);
        expect(el["pattern-lazy-example"]).toBe(instance);
        expect(el.textContent).toBe("initialized");
    });

    it("4 - initializes the real pattern when scanned by the registry.", async function () {
        document.body.innerHTML = `
            <div class="pat-lazy-example" id="one"></div>
            <div class="pat-lazy-example" id="two"></div>
        `;
        registry.register(LazyPattern);
        registry.scan(document.body);

        await LazyPattern.load();
        await events.await_event(document.querySelector("#one"), "init.lazy-example.patterns");

        expect(load).toHaveBeenCalledTimes(1);
        expect(document.querySelector("#one").textContent).toBe("initialized");
        expect(document.querySelector("#two").textContent).toBe("initialized");
    });

    it("5 - replaces itself in the registry with the real pattern.", async function () {
        registry.register(LazyPattern);
        expect(registry.patterns["lazy-example"]).toBe(LazyPattern);

        await LazyPattern.load();
        expect(registry.patterns["lazy-example"]).toBe(RealPattern);
    });

    it("6 - does not replace another pattern registered under the same name.", async function () {
        registry.register(RealPattern);
        await LazyPattern.load();
        expect(registry.patterns["lazy-example"]).toBe(RealPattern);
    });

    it("7 - can be awaited with events.await_pattern_init.", async function () {
        const el = document.createElement("div");
        document.body.appendChild(el);

        await events.await_pattern_init(new LazyPattern(el));

        expect(el["pattern-lazy-example"]).toBeInstanceOf(RealPattern);
        expect(el.textContent).toBe("initialized");
    });

    it("8 - events.await_pattern_init rejects if loading failed.", async function () {
        load.mockImplementationOnce(async () => {
            throw new Error("Network error");
        });
        const el = document.createElement("div");

        await expect(events.await_pattern_init(new LazyPattern(el))).rejects.toThrow(
            "The pattern could not be loaded."
        );
    });

    it("9 - resolves to null and allows to retry when loading fails.", async function () {
        load.mockImplementationOnce(async () => {
            throw new Error("Network error");
        });
        const el = document.createElement("div");

        expect(await new LazyPattern(el)).toBe(null);
        expect(await new LazyPattern(el)).toBeInstanceOf(RealPattern);
        expect(load).toHaveBeenCalledTimes(2);
    });
});
