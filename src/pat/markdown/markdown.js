/**
 * pat-markdown registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./markdown--implementation.js
 *
 * The pat-inject integration for markdown resources stays in this module, so
 * that injecting markdown files works without a pat-markdown element on the
 * page.
 */
import $ from "jquery";
import create_lazy_pattern from "../../core/lazy-pattern";
import dom from "../../core/dom";
import registry from "../../core/registry";
import utils from "../../core/utils";

const is_markdown_resource = /\.md$/;

const Pattern = create_lazy_pattern({
    name: "markdown",
    trigger: ".pat-markdown",
    load: () => import("./markdown--implementation"),
});

dom.document_ready(() => {
    $(document.body).on(
        "patterns-inject-triggered.pat-markdown",
        "a.pat-inject",
        function identifyMarkdownURLs() {
            /* Identify injected URLs which point to markdown files and set their
             * datatype so that we can register a type handler for them.
             */
            const cfgs = $(this).data("pat-inject");
            cfgs.forEach(function (cfg) {
                if (is_markdown_resource.test(cfg.url)) {
                    cfg.dataType = "markdown";
                }
            });
        }
    );
});

async function register_external_handlers() {
    await utils.timeout(1);

    const inject = registry.patterns.inject;
    if (inject) {
        inject.registerTypeHandler("markdown", {
            async sources(cfgs, data) {
                return await Promise.all(
                    cfgs.map(async function (cfg) {
                        // Await the instance, as the pattern is loaded lazily.
                        const pat = await new Pattern(cfg.$target[0]);
                        const rendered = await pat.renderForInjection(cfg, data);
                        return rendered;
                    })
                );
            },
        });
    }
}
register_external_handlers();

registry.register(Pattern);
export default Pattern;
export { Pattern };
