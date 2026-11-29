/**
 * pat-gallery registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./gallery--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "gallery",
    trigger: ".pat-gallery",
    load: () => import("./gallery--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
