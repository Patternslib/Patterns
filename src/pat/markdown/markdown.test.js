import $ from "jquery";
import inject from "../inject/inject";
import Pattern from "./markdown";
import Implementation from "./markdown--implementation";
import utils from "../../core/utils";

describe("pat-markdown registration module", function () {
    afterEach(function () {
        document.body.innerHTML = "";
    });

    it("registers a lazily loaded pattern with the implementation's metadata.", function () {
        expect(Pattern.lazy).toBe(true);
        expect(Pattern.name).toBe(Implementation.name);
        expect(Pattern.trigger).toBe(Implementation.trigger);
        expect(Pattern.order ?? 1000).toBe(Implementation.order ?? 1000);
    });

    it("loads the implementation.", async function () {
        expect(await Pattern.load()).toBe(Implementation);
    });

    it("registers a markdown type handler for pat-inject.", async function () {
        // The handler is registered one tick after the module was loaded.
        await utils.timeout(1);

        document.body.innerHTML = `<div id="target"></div>`;
        const cfg = {
            url: "README.md",
            $target: $("#target"),
        };
        const sources = await inject.callTypeHandler("markdown", "sources", inject, [
            [cfg],
            "# Title\n\nSome *text*.",
        ]);

        expect(sources.length).toBe(1);
        const rendered = sources[0][0];
        expect(rendered.querySelector("h1").textContent).toBe("Title");
        expect(rendered.querySelector("em").textContent).toBe("text");
        expect(rendered.getAttribute("data-src")).toBe("README.md");
    });

    it("marks pat-inject URLs to markdown resources with the markdown data type.", async function () {
        document.body.innerHTML = `
            <a class="pat-inject" href="README.md"></a>
            <a class="pat-inject" href="page.html"></a>
        `;
        const [md_link, html_link] = document.querySelectorAll("a");
        const md_cfgs = [{ url: "README.md" }];
        const html_cfgs = [{ url: "page.html" }];
        $(md_link).data("pat-inject", md_cfgs);
        $(html_link).data("pat-inject", html_cfgs);

        $(md_link).trigger("patterns-inject-triggered");
        $(html_link).trigger("patterns-inject-triggered");

        expect(md_cfgs[0].dataType).toBe("markdown");
        expect(html_cfgs[0].dataType).toBeUndefined();
    });
});
