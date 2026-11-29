/**
 * Patterns pat-polyfill-colour - Polyfill for colour inputs.
 *
 * Copyright 2014 Marko Durkovic
 * Copyright 2014 Simplon B.V. - Wichert Akkerman
 */
import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import registry from "../../core/registry";

class Pattern extends BasePattern {
    static name = "polyfill-color";
    static trigger = "input.pat-colour-picker,input.pat-color-picker";

    spectrum_initialized = false;

    async init() {
        await import("spectrum-colorpicker");
        if (window.__patternslib_import_styles) {
            import("./_colour-picker.scss");
        }
        if (this.destroyed) {
            return;
        }
        this.$el = $(this.el);
        this.$el.spectrum({ preferredFormat: "hex" });
        this.spectrum_initialized = true;
    }

    destroy() {
        if (this.spectrum_initialized) {
            // Removes the colour picker container and its event listeners.
            this.$el.spectrum("destroy");
            this.spectrum_initialized = false;
        }
        super.destroy();
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
