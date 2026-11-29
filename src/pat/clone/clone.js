/* Clone pattern */
import $ from "jquery";
import Parser from "../../core/parser";
import registry from "../../core/registry";
import { BasePattern } from "../../core/basepattern";
import logging from "../../core/logging";
import dom from "../../core/dom";
import utils from "../../core/utils";

const log = logging.getLogger("pat-clone");
const TEXT_NODE = 3;

export const parser = new Parser("clone");
parser.addArgument("max");
parser.addArgument("template", ":first");
parser.addArgument("trigger-element", ".add-clone");
parser.addArgument("remove-element", ".remove-clone");
parser.addArgument("remove-behaviour", "confirm", ["confirm", "none"]);
parser.addArgument(
    "remove-confirmation",
    "Are you sure you want to remove this element?"
);
parser.addArgument("clone-element", ".clone");
parser.addAlias("remove-behavior", "remove-behaviour");

class Pattern extends BasePattern {
    static name = "clone";
    static trigger = ".pat-clone";
    static parser = parser;

    init() {
        this.$el = $(this.el);
        if (this.options.template.lastIndexOf(":", 0) === 0) {
            this.template = $(this.options.template, this.el)[0];
        } else {
            this.template = document.querySelector(this.options.template);
        }

        this.bind_trigger(document.body);

        const clones = this.el.querySelectorAll(this.options.cloneElement);
        this.num_clones = clones.length;
        for (const clone of clones) {
            this.bind_remove(clone);
        }
    }

    get clone_triggers() {
        // All clone triggers in the document.
        return document.querySelectorAll(this.options.triggerElement);
    }

    clone() {
        if (this.num_clones >= this.options.max) {
            alert("Sorry, only " + this.options.max + " elements allowed.");
            return;
        }
        this.num_clones += 1;

        let $clone =
            this.template.nodeName === "TEMPLATE"
                ? $([...this.template.content.children]).clone()
                : $(this.template).safeClone();

        const ids = ($clone.attr("id") || "").split(" ").filter((it) => it);
        $clone.removeAttr("id").removeClass("disable-patterns");
        $.each(
            ids,
            function (idx, id) {
                // Re-add all ids that have the substring #{1} in them, while
                // also replacing that substring with the number of clones.
                if (id.indexOf("#{1}") !== -1) {
                    $clone.attr(
                        "id",
                        $clone.attr("id")
                            ? $clone.attr("id") + " "
                            : "" + id.replace("#{1}", this.num_clones)
                    );
                }
            }.bind(this)
        );

        $clone.appendTo(this.$el);
        $clone
            .children()
            .addBack()
            .contents()
            .addBack()
            .filter(this.incrementValues.bind(this));

        this.bind_trigger($clone);
        this.bind_remove($clone);

        $clone.prop("hidden", false);
        registry.scan($clone);

        $clone.trigger("pat-update", {
            pattern: "clone",
            action: "added",
            dom: $clone[0],
        });
        if (this.num_clones >= this.options.max) {
            for (const el_ of this.clone_triggers) {
                dom.hide(el_);
            }
        }
    }

    incrementValues(idx, el) {
        const $el = $(el);
        $el.children().addBack().contents().filter(this.incrementValues.bind(this));
        const callback = function (idx, attr) {
            if (attr.name === "type" || !$el.attr(attr.name)) {
                return;
            }
            try {
                $el.attr(
                    attr.name,
                    $el.attr(attr.name).replace("#{1}", this.num_clones)
                );
            } catch (e) {
                log.warn(e);
            }
        };
        if (el.nodeType !== TEXT_NODE) {
            $.each(el.attributes, callback.bind(this));
        } else if (el.data.length) {
            el.data = el.data.replace("#{1}", this.num_clones);
        }
    }

    bind_trigger(triggers) {
        // Bind clone trigger
        for (const node of utils.ensureArray(triggers)) {
            for (const trigger of dom.querySelectorAllAndMe(
                node,
                this.options.triggerElement
            )) {
                // The triggers can be anywhere in the document. Register the
                // event listeners instance scoped so that they are removed
                // when the pattern is destroyed.
                this.add_event_listener(trigger, "click", "clone", () => this.clone());
            }
        }
    }

    bind_remove(clone) {
        for (const node of utils.ensureArray(clone)) {
            for (const remove_button of dom.querySelectorAllAndMe(
                node,
                this.options.remove.element
            )) {
                this.add_event_listener(remove_button, "click", "remove", () => {
                    if (this.options.remove.behaviour === "confirm") {
                        if (window.confirm(this.options.remove.confirmation) === true) {
                            this.remove(clone);
                        }
                    } else {
                        this.remove(clone);
                    }
                });
            }
        }
    }

    remove(clone) {
        for (const node of utils.ensureArray(clone)) {
            // Remove the event listeners within the removed clone.
            for (const it of dom.querySelectorAllAndMe(
                node,
                `${this.options.triggerElement}, ${this.options.remove.element}`
            )) {
                this.remove_event_listener(it);
            }
            node.remove();
            this.$el.trigger("pat-update", {
                pattern: "clone",
                action: "removed",
                dom: node,
            });
        }
        this.num_clones -= 1;
        if (this.num_clones < this.options.max) {
            for (const el_ of this.clone_triggers) {
                dom.show(el_);
            }
        }
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
