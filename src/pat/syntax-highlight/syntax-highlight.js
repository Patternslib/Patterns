/**
 * pat-syntax-highlight registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./syntax-highlight--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "syntax-highlight",
    trigger: ".pat-syntax-highlight",
    load: () => import("./syntax-highlight--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
