/**
 * pat-display-time registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./display-time--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "display-time",
    trigger: ".pat-display-time",
    load: () => import("./display-time--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
