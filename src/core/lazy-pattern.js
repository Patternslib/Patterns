/**
 * Lazily loaded patterns.
 *
 * Create a lightweight placeholder pattern class, which is registered in the
 * patterns registry instead of the real pattern class. The real pattern
 * implementation is only loaded when the pattern is used for the first time.
 * This keeps the pattern implementation out of the eagerly loaded bundle.
 *
 * Usage - in ``example.js``:
 *
 *     import registry from "../../core/registry";
 *     import create_lazy_pattern from "../../core/lazy-pattern";
 *
 *     const Pattern = create_lazy_pattern({
 *         name: "example",
 *         trigger: ".pat-example",
 *         load: () => import("./example--implementation"),
 *     });
 *     registry.register(Pattern);
 *     export default Pattern;
 *
 * The implementation module ``example--implementation.js`` contains the
 * BasePattern based class as its default export.
 *
 * Instantiating the placeholder class returns a Promise, which resolves to the
 * instance of the real pattern class. So the registry and code doing
 * ``await new registry.patterns.example(el)`` keep working.
 *
 * After the implementation was loaded, the registry entry is replaced with
 * the real pattern class.
 */
import logging from "./logging";
import registry from "./registry";

const log = logging.getLogger("lazy-pattern");

export function create_lazy_pattern({ name, trigger, order, load }) {
    let loading = null;

    class LazyPattern {
        static name = name;
        static trigger = trigger;
        static order = order;
        static lazy = true;

        static async load() {
            if (!loading) {
                loading = load()
                    .then((module) => {
                        const Pattern = module.default;
                        if (registry.patterns[name] === LazyPattern) {
                            // Swap the placeholder for the real pattern, so
                            // that further instantiations are done directly.
                            registry.patterns[name] = Pattern;
                        }
                        return Pattern;
                    })
                    .catch((error) => {
                        // Allow to retry loading.
                        loading = null;
                        throw error;
                    });
            }
            return await loading;
        }

        constructor(el, options, trigger) {
            // Return a Promise instead of the instance. This is allowed for
            // classes which do not extend another class.
            return LazyPattern.load().then(
                (Pattern) => new Pattern(el, options, trigger),
                (error) => {
                    log.error(`Could not load the pattern ${name}.`, error);
                    return null;
                },
            );
        }
    }

    return LazyPattern;
}

export default create_lazy_pattern;
