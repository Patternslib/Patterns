import Pattern from "./syntax-highlight";
import Implementation from "./syntax-highlight--implementation";

describe("pat-syntax-highlight registration module", function () {
    it("registers a lazily loaded pattern with the implementation's metadata.", function () {
        expect(Pattern.lazy).toBe(true);
        expect(Pattern.name).toBe(Implementation.name);
        expect(Pattern.trigger).toBe(Implementation.trigger);
        expect(Pattern.order ?? 1000).toBe(Implementation.order ?? 1000);
    });

    it("loads the implementation.", async function () {
        expect(await Pattern.load()).toBe(Implementation);
    });
});
