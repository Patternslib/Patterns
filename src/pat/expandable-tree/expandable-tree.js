import $ from "jquery";
import { BasePattern } from "../../core/basepattern";
import inject from "../inject/inject";
import Parser from "../../core/parser";
import registry from "../../core/registry";

// The parser is used for the folders (``li.folder[data-pat-expandable]``)
// within the tree and not for the pattern element itself.
export const parser = new Parser("expandable");
parser.addArgument("load-content");

class Pattern extends BasePattern {
    static name = "expandable";
    static trigger = "ul.pat-expandable";

    init() {
        const $el = $(this.el);

        // make sure inject folders have a ul
        $el.find(".folder[data-pat-expandable]:not(:has(ul))").append("<ul />");

        // find all folders that contain a ul
        const $folders = $el.find("li.folder:has(ul)");

        // inject span.toggle as first child of each folder
        $folders.prepend("<span class='toggle'></span>");

        // all folders are implicitly closed
        $folders.filter(":not(.open,.closed)").addClass("closed");

        // trigger open event for open folders
        $folders.filter(".open").trigger("patterns-folder-open");

        // wire spans as control elements
        for (const ctrl of this.el.querySelectorAll("span.toggle")) {
            this.add_event_listener(ctrl, "click", "toggle", () => {
                const folder = ctrl.parentElement;
                folder.classList.toggle("open");
                folder.classList.toggle("closed");
                if (folder.matches(".open[data-pat-expandable]")) {
                    this.load_content(folder);
                }
            });
        }
    }

    load_content(folder) {
        const $folder = $(folder);
        const url = parser.parse($folder).loadContent;
        const components = url.split("#");
        const base_url = components[0];
        const id = components[1] ? "#" + components[1] : "body";
        const opts = [
            {
                url: base_url,
                source: id,
                $target: $folder.find("ul"),
                dataType: "html",
            },
        ];
        inject.execute(opts, $folder);
    }
}

registry.register(Pattern);
export default Pattern;
export { Pattern };
