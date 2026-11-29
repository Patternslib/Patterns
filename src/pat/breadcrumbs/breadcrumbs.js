/**
 * Patterns breadcrumbs - breadcrumb trails
 *
 * Copyright 2012-2013 Florian Friesdorf
 * Copyright 2012 Simplon B.V. - Wichert Akkerman
 */

import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import registry from "../../core/registry";

class Pattern extends BasePattern {
    static name = "breadcrumbs";
    static trigger = "nav.pat-breadcrumbs";

    init() {
        const $el = (this.$el = $(this.el));

        // wrap elements in a DIV that will be shifted around
        const $content = (this.$content = $el
            .children()
            .wrapAll("<div class='pat-breadcrumbs-content'></div>")
            .parent());

        // shift ctrl
        const $ctrl = (this.$ctrl = $("<span class='button shift'>shift</span>").prependTo(
            $el
        ));

        let shifted = false;
        let shifting = false;
        let difference = 0;
        const shifter = function (toggle) {
            return function () {
                let margin;
                if (toggle) {
                    margin = shifted ? 0 : difference;
                    $content.animate({ "margin-left": margin }, function () {
                        $ctrl.toggleClass("shift-right shift-left");
                        shifted = !shifted;
                    });
                } else {
                    margin = shifted ? difference : 0;
                    $content.css({ "margin-left": margin });
                }
            };
        };

        const maybeshift = function () {
            // account for other stuff on the same line (100px)
            difference = $el.innerWidth() - $content.width() - 100;

            if (difference < 0) {
                // we should be shifting
                if (!shifting) {
                    shifting = true;
                    $el.addClass("shifting");
                    $ctrl.removeClass("shift-right");
                    $ctrl.addClass("shift-left");
                    $ctrl.on("click.pat-breadcrumbs", shifter(true));
                    $ctrl.click();
                } else {
                    // a shifter that keeps state
                    shifter(false)();
                }
            } else {
                // we should not be shifting
                if (shifting) {
                    $content.animate({ "margin-left": 0 }, function () {
                        shifted = false;
                        shifting = false;
                        $el.removeClass("shifting");
                        $ctrl.removeClass("shift-left shift-right");
                        $ctrl.off(".pat-breadcrumbs");
                    });
                }
            }
        };
        this.add_event_listener(window, "resize", "maybeshift", maybeshift);

        const recalculate = function () {
            // set fixed width on content
            const width = $content
                .children()
                .toArray()
                .reduce(function (acc, el) {
                    // outerWidth is buggy http://bugs.jquery.com/ticket/8443 so
                    // add a magic buffer value of 5.
                    // XXX: maybe make the buffer configurable.
                    return acc + $(el).outerWidth(true) + 5;
                }, 0);
            $content.width(width);
            maybeshift();
        };
        $el.on("pat-breadcrumbs-changed.pat-breadcrumbs", recalculate);
        recalculate();
    }

    destroy() {
        if (this.$el) {
            // Only clean up, if the pattern was initialized.
            this.$el.off(".pat-breadcrumbs");
            this.$ctrl.off(".pat-breadcrumbs");
            // Stop running animations, so that their callbacks are not run.
            this.$content.stop(true);
        }
        super.destroy();
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
