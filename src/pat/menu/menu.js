import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import registry from "../../core/registry";

export const parser = new Parser("menu");
parser.addArgument("nav-item-selector", "li"); // CSS Selector for navigation items.

class Pattern extends BasePattern {
    static name = "menu";
    static trigger = ".pat-menu";
    static parser = parser;

    timer = null;

    init() {
        this.$el = $(this.el);
        const self = this;
        this.$el.find(this.options.navItemSelector).each(function () {
            const $it = $(this);
            $it.addClass("closed")
                .on("mouseover.pat-menu", self.mouseOverHandler.bind(self))
                .on("mouseout.pat-menu", self.mouseOutHandler.bind(self));
            if ($it.children(self.options.navItemSelector).length > 0) {
                $it.addClass("hasChildren");
            }
        });
    }

    destroy() {
        this.clear_timer();
        this.$el?.find(this.options.navItemSelector).off(".pat-menu");
        super.destroy();
    }

    clear_timer() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    openMenu(it) {
        this.clear_timer();
        it = $(it);
        if (!it.hasClass("open")) {
            it.siblings(".open").each((idx, sibling) => {
                this.closeMenu(sibling);
            });
            it.addClass("open").removeClass("closed");
        }
    }

    closeMenu(it) {
        $(it).find(".open").addBack().removeClass("open").addClass("closed");
    }

    mouseOverHandler(ev) {
        this.openMenu(ev.currentTarget);
    }

    mouseOutHandler(ev) {
        this.clear_timer();
        const it = ev.currentTarget;
        this.timer = setTimeout(() => {
            this.timer = null;
            this.closeMenu(it);
        }, 1000);
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
