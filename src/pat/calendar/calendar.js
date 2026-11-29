/**
 * pat-calendar registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./calendar--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "calendar",
    trigger: ".pat-calendar",
    load: () => import("./calendar--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
