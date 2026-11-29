/**
 * pat-sortable registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./sortable--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "sortable",
    trigger: ".pat-sortable",
    load: () => import("./sortable--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
