import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import logging from "../../core/logging";
import Parser from "../../core/parser";
import registry from "../../core/registry";

const log = logging.getLogger("pat.image-crop");

export const parser = new Parser("image-crop");
parser.addArgument("preview-id", "");
parser.addArgument("preview-height", 0);
parser.addArgument("preview-width", 0);
parser.addArgument("aspect-ratio", 1);
parser.addArgument("form-id", "");
parser.addArgument("initial-sel", "0 0 0 0");
parser.addArgument("min-size", "0 0");
parser.addArgument("max-size", "0 0");
parser.addArgument("input-prefix", "");

class Pattern extends BasePattern {
    static name = "image-crop";
    static trigger = "img.pat-image-crop";
    static parser = parser;

    inputNames = ["x1", "y1", "x2", "y2", "w", "h"];

    // The Jcrop API, available after the image has been loaded.
    api = null;

    async init() {
        await import("jquery-jcrop");
        if (this.destroyed) {
            return;
        }

        this.$el = $(this.el);
        const options = this.options;

        // Initialize the preview parameters
        if (options.preview.id.length === 0) {
            this.preview = false;
        } else {
            this.preview = {};
            this.preview.element = $(options.preview.id);
            if (this.preview.element.length === 0) {
                log.error("Invalid preview element ID supplied: " + options.preview.id);
                return;
            }
            if (options.preview.width > 0 && options.preview.height > 0) {
                this.preview.width = options.preview.width;
                this.preview.height = options.preview.height;
            } else {
                this.preview.width = this.preview.element.parent().width();
                this.preview.height = this.preview.element.parent().height();
            }
        }

        // Set the form ID
        if (options.formId.length === 0) {
            // no form ID supplied. Look for the closest parent form element
            this.form = this.$el.closest("form");
            if (this.form.length === 0) {
                log.error("No form specified or found");
                return;
            }
        } else {
            this.form = $(options.formId);
            if (this.form.length === 0) {
                log.error("Invalid form ID supplied: " + options.formId);
            }
        }

        // Setup form inputs
        this.prefix = options.inputPrefix;
        this.inputs = {};
        for (const name of this.inputNames) {
            this.inputs[name] = this._setupInput(this.form, this.prefix, name);
        }

        //
        // Initial coordinates
        //
        let initial_coords;
        const ic = this._parseOpt(options.initialSel);
        if (ic.length !== 4) {
            log.warn("Invalid coordinates for initial selection");
        } else if (ic[2] - ic[0] > 0 && ic[3] - ic[1] > 0) {
            initial_coords = ic;
        }

        const handler = (c) => {
            this.onSelect(c);
        };

        const pattern = this;
        this.$el.Jcrop(
            {
                onChange: handler,
                onSelect: handler,
                onRelease: handler,
                aspectRatio: options.aspectRatio,
                setSelect: initial_coords,
                minSize: this._parseOpt(options.minSize),
                maxSize: this._parseOpt(options.maxSize),
            },
            function () {
                // Called when the image is loaded and Jcrop is set up.
                // ``this`` is the Jcrop API.
                pattern.api = this;
                if (pattern.destroyed) {
                    // Destroyed while waiting for the image to be loaded.
                    pattern.api.destroy();
                    pattern.api = null;
                    return;
                }
                pattern.onSelect(this.tellSelect());
            },
        );
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.api?.destroy();
        this.api = null;
        super.destroy();
    }

    _setupInput($form, prefix, name) {
        let input = $form.find("input[name=" + prefix + name + "]");
        if (input.length === 0) {
            input = $('<input type="hidden" name="' + prefix + name + '" />').appendTo(
                $form,
            );
        }
        return input;
    }

    _parseOpt(val) {
        return val
            .replace(/\s{2,}/g, " ")
            .trim()
            .split(" ")
            .map((it) => parseInt(it, 10));
    }

    onSelect(c) {
        if (this.preview) {
            this.updatePreview(c);
        }
        this.updateInputs(c);
    }

    updatePreview(c) {
        if (!this.api) {
            return;
        }
        if (parseInt(c.w, 10) > 0) {
            const rx = this.preview.width / c.w;
            const ry = this.preview.height / c.h;
            const bounds = this.api.getBounds();

            this.preview.element.css({
                width: Math.round(rx * bounds[0]) + "px",
                height: Math.round(ry * bounds[1]) + "px",
                marginLeft: "-" + Math.round(rx * c.x) + "px",
                marginTop: "-" + Math.round(ry * c.y) + "px",
            });
        }
    }

    updateInputs(c) {
        if (c && c.w && parseInt(c.w, 10) > 0) {
            this.inputs.x1.attr("value", c.x);
            this.inputs.y1.attr("value", c.y);
            this.inputs.x2.attr("value", c.x2);
            this.inputs.y2.attr("value", c.y2);
            this.inputs.w.attr("value", c.w);
            this.inputs.h.attr("value", c.h);
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
