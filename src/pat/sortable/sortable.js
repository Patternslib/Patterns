import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import dom from "../../core/dom";
import Parser from "../../core/parser";
import registry from "../../core/registry";

export const parser = new Parser("sortable");
parser.addArgument("selector", "li");
parser.addArgument("drag-class", "dragged"); // Class to apply to item that is being dragged.
parser.addArgument("drop"); // Callback function for when item is dropped (null)

// BBB for the mockup sortable pattern.
parser.addAlias("dragClass", "drag-class");

class Pattern extends BasePattern {
    static name = "sortable";
    static trigger = ".pat-sortable";
    static parser = parser;

    init() {
        if (window.__patternslib_import_styles) {
            import("./_sortable.scss");
        }
        this.$el = $(this.el);
        this.$form = this.$el.closest("form");
        this.recordPositions().initScrolling();

        // Use an instance specific namespace. The ``.pat-sortable``
        // namespace is used for the drag handlers which are removed on
        // drag end.
        this.namespace = `pat-sortable--${this.uuid}`;
        this.$el.on(`pat-update.${this.namespace}`, (ev, data) =>
            this.onPatternUpdate(ev, data)
        );
        this.$el.on(`patterns-injected.${this.namespace}`, () =>
            this.recordPositions()
        );
    }

    destroy() {
        if (this.$el) {
            // Only clean up, if the pattern was initialized.
            this.$el.off(`.${this.namespace}`);
            this.$el.off(".pat-sortable");
            this.$sortables?.off(".pat-sortable");
        }
        super.destroy();
    }

    onPatternUpdate(ev, data) {
        /* Handler which gets called when pat-update is triggered within
         * the .pat-sortable element.
         */
        if (data?.pattern !== "clone" || data?.action !== "added") {
            // Nothing to do.
            return;
        }
        this.recordPositions();
    }

    recordPositions() {
        // use only direct descendants to support nested lists
        this.$sortables = this.$el.children().filter(this.options.selector);
        this.$sortables.each(function (idx) {
            $(this).data("patterns.sortable", { position: idx });
            // Add `.sortable-item` class to each sortable.
            this.classList.add("sortable-item");
        });
        this.addHandles();
        return this;
    }

    addHandles() {
        for (const sortable of this.$sortables) {
            // Ignore the handles of nested sortables.
            const handles = dom
                .querySelectorAllAndMe(sortable, ".sortable-handle")
                .filter((handle) => handle.closest(this.trigger) === this.el);
            if (handles.length === 0) {
                // TODO: we should change to a <button>.
                const handle = document.createElement("a");
                handle.textContent = "⇕";
                handle.classList.add("sortable-handle");
                handle.setAttribute("draggable", "true");
                handle.setAttribute("href", "#");
                //handle.setAttribute("title", "Drag to reorder"); // TODO: specify if that should be kept.
                handle.setAttribute("aria-label", "Drag to reorder");
                sortable.appendChild(handle);
                handles.push(handle);
            }

            for (const handle of handles) {
                // TODO: remove when element is a button.
                this.add_event_listener(handle, "click", "handle-click", (e) => {
                    e.preventDefault();
                });
                this.add_event_listener(handle, "dragstart", "handle-dragstart", (e) =>
                    this.onDragStart(e)
                );
                this.add_event_listener(handle, "dragend", "handle-dragend", (e) =>
                    this.onDragEnd(e)
                );
            }
        }
    }

    initScrolling() {
        // invisible scroll activation areas
        var scrollup = $('<div id="pat-scroll-up">&nbsp;</div>'),
            scrolldn = $('<div id="pat-scroll-dn">&nbsp;</div>'),
            scroll = $().add(scrollup).add(scrolldn);
        scrollup.css({ top: 0 });
        scrolldn.css({ bottom: 0 });
        scroll.css({
            position: "fixed",
            zIndex: 999999,
            height: 32,
            left: 0,
            right: 0,
        });
        scroll.on("dragover", function (ev) {
            ev.preventDefault();
            if ($("html,body").is(":animated")) {
                return;
            }
            var newpos =
                $(window).scrollTop() +
                ($(this).attr("id") === "pat-scroll-up" ? -32 : 32);
            $("html,body").animate({ scrollTop: newpos }, 50, "linear");
        });
        return this;
    }

    onDragEnd(ev) {
        const $dragged = $(ev.target.closest(this.options.selector));
        $dragged.removeClass(this.options.dragClass);
        this.$sortables.off(".pat-sortable");
        this.$el.off(".pat-sortable");
        $("#pat-scroll-up, #pat-scroll-dn").detach();
        var change = this.submitChangedAmount(
            $(ev.target).closest(this.options.selector)
        );
        // Call the optionally passed-in callback function
        if (this.options.drop) {
            this.options.drop($dragged, change);
        }
        // Inform other patterns about sorting changes
        $dragged.trigger("pat-update", {
            pattern: "sortable",
            action: "changed",
            dom: $dragged[0],
        });
    }

    submitChangedAmount($dragged) {
        /* If we are in a form, then submit the form with the right amount
         * that the sortable element was moved up or down.
         */
        var $amount_input = this.$form.find(".sortable-amount");
        if ($amount_input.length === 0) {
            return;
        }
        var old_position = $dragged.data("patterns.sortable").position;
        this.recordPositions();
        var new_position = $dragged.data("patterns.sortable").position;
        var change = Math.abs(new_position - old_position);
        var direction = (new_position > old_position && "down") || "up";
        if (this.$form.length > 0) {
            $amount_input.val(change);
            if (direction == "up") {
                $dragged.find(".sortable-button-up").click();
            } else {
                $dragged.find(".sortable-button-down").click();
            }
        }
        return change;
    }

    onDragStart(ev) {
        const $dragged = $(ev.target.closest(this.options.selector));
        var that = this;
        if (ev.dataTransfer) {
            // Firefox seems to need this set to any value
            ev.dataTransfer.setData("Text", "");
            ev.dataTransfer.effectAllowed = ["move"];
            if ("setDragImage" in ev.dataTransfer) {
                ev.dataTransfer.setDragImage($dragged[0], 0, 0);
            }
        }
        $dragged.addClass(this.options.dragClass);

        // Scroll the list if near the borders
        this.$el.on(
            "dragover.pat-sortable",
            function (ev) {
                ev.preventDefault();
                if (this.$el.is(":animated")) return;

                var pos = ev.originalEvent.clientY + $("body").scrollTop();
                if (pos - this.$el.safeOffset().top < 32)
                    this.$el.animate(
                        { scrollTop: this.$el.scrollTop() - 32 },
                        50,
                        "linear"
                    );
                else if (this.$el.safeOffset().top + this.$el.height() - pos < 32)
                    this.$el.animate(
                        { scrollTop: this.$el.scrollTop() + 32 },
                        50,
                        "linear"
                    );
            }.bind(this)
        );

        this.$sortables.on(
            "dragover.pat-sortable",
            function (ev) {
                // list elements are only drop targets when one element of the
                // list is being dragged. avoids dragging between lists.
                var $dropTarget = $(ev.target).closest(that.options.selector),
                    midlineY =
                        $dropTarget.safeOffset().top -
                        $(document).scrollTop() +
                        $dropTarget.height() / 2;

                if ($dropTarget.is($dragged)) {
                    return;
                }
                $dropTarget.removeClass("drop-target-above drop-target-below");
                if (ev.originalEvent.clientY > midlineY)
                    $dropTarget.addClass("drop-target-below");
                else $dropTarget.addClass("drop-target-above");
                ev.preventDefault();
            }.bind(this)
        );

        this.$sortables.on(
            "dragleave.pat-sortable",
            function () {
                this.$sortables.removeClass("drop-target-above drop-target-below");
            }.bind(this)
        );

        this.$sortables.on("drop.pat-sortable", function (ev) {
            var $dropTarget = $(ev.target).closest(that.options.selector);
            if ($dropTarget.is($dragged)) {
                return;
            }
            if ($dropTarget.hasClass("drop-target-below")) {
                $dropTarget.after($dragged);
            } else {
                $dropTarget.before($dragged);
            }
            $dropTarget.removeClass("drop-target-above drop-target-below");
            ev.preventDefault();
        });
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
