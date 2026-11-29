/**
 * pat-date-picker registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./date-picker--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "date-picker",
    trigger: ".pat-date-picker",
    load: () => import("./date-picker--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
