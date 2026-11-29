/**
 * pat-auto-suggest registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./auto-suggest--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "autosuggest",
    trigger: ".pat-autosuggest,.pat-auto-suggest",
    load: () => import("./auto-suggest--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
