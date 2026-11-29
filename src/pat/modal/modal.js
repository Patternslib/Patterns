/**
 * pat-modal registration module.
 *
 * The pattern implementation is loaded lazily when the pattern is used for
 * the first time. Import the implementation module to use the pattern class
 * or its parser directly:
 * ./modal--implementation.js
 */
import create_lazy_pattern from "../../core/lazy-pattern";
import registry from "../../core/registry";

const Pattern = create_lazy_pattern({
    name: "modal",
    trigger: "div.pat-modal, a.pat-modal, form.pat-modal, .pat-modal.pat-subform",
    load: () => import("./modal--implementation"),
});

registry.register(Pattern);
export default Pattern;
export { Pattern };
