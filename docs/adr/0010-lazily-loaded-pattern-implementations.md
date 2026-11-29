# 0010 Lazily loaded pattern implementations

Status: Accepted (2026-11-29)

## Context

All patterns imported in `src/patterns.js` end up in one eagerly loaded
patterns chunk, which every page loads. Before this change it was about
201 KB minified, of which about 148 KB was pattern code and about 10 KB were
lookup maps of dynamic import contexts (ADR 0007). Heavy third party
libraries were already imported dynamically, but the pattern code itself
was not, even on pages which don't use the pattern.

Mockup already splits patterns into a thin registration module and a lazily
imported `--implementation` module. The convention started there with the
controlpanel patterns (Mockup commit fe0380c46, 2021-11-25) and is used for
several patterns since (e.g. Mockup's `pat/modal/modal.js`). Mockup's
patterns are `Base` patterns though, while the patterns split here are class
based (ADR 0009). See "Alternatives considered".

Other code instantiates patterns from the registry directly, e.g.
`new registry.patterns.markdown(el)` in pat-tooltip or
`await new registry.patterns[name](el)` in Mockup. Registry code of other
Module Federation bundles also instantiates registry entries with `new`.

## Decision

- `core/lazy-pattern.js` provides `create_lazy_pattern({name, trigger,
  order, load})`. It returns a small placeholder class which is registered
  instead of the real class. Instantiating it loads the implementation and
  returns a Promise of the real pattern instance. A class constructor may
  return an object, so the registry and other code using `new` keep working
  unchanged. Once loaded, the registry entry is replaced by the real class.
- `events.await_pattern_init` also accepts such a Promise, so
  `await events.await_pattern_init(new Pattern(el))` keeps working.
- A split pattern `pat/NAME/NAME.js` only contains the registration and
  module level code which must run on page load. The class lives in
  `pat/NAME/NAME--implementation.js`, which still registers itself, so
  importing it directly gives an eagerly registered pattern. Code which needs
  the class or the parser imports the `--implementation` module.
- Split are patterns where it makes a difference (roughly 2 KB minified or
  more, including dynamic import lookup maps): calendar, navigation,
  scroll-marker, auto-suggest, date-picker, datetime-picker, display-time,
  sortable, modal, notification, bumper, image-crop, clone, masonry,
  gallery, carousel, auto-submit, markdown and syntax-highlight.
- Kept eager, because lazy loading would break them or change what users
  see:
  - pat-inject and pat-ajax: shared services, used by many patterns and on
    almost every page anyway (ADR 0009).
  - pat-validation: must register its submit handlers before pat-inject.
  - pat-tooltip: imported as class and parser by Mockup and pat-tiptap.
  - pat-depends, pat-collapsible, pat-stacks, pat-toggle: they hide or show
    content on initialization. Loading them later would flash content in the
    wrong state.
  - pat-bind: renders bound values on initialization.
  - pat-tabs, pat-auto-scale, pat-equaliser: they adjust the layout on
    initialization.
  - Transform-only patterns (pat-legend, pat-focus) and small patterns, for
    which the registration module would eat most of the gain.

## Alternatives considered

- **Grafting the implementation's prototype onto the registration pattern**
  (Mockup's current approach, e.g. `pat/modal/modal.js`): the registration
  module is a `Base` pattern whose `init()` imports the implementation and
  copies its prototype onto the running instance with `$.extend`. This
  relies on `Base` specifics and does not work for `BasePattern` classes:
  class methods are not enumerable and are not copied, class fields are
  created by the implementation's constructor which never runs, private
  fields throw when accessed on an object not constructed by their class,
  and `BasePattern` parses the options with the implementation's static
  parser before `init()` runs.
- **Wrapping a separate implementation instance** (Mockup's pat-tinymce
  since 2022): the registration pattern creates an implementation object in
  its `init()` and keeps it as `this.instance`. With a `BasePattern` class
  as implementation, there are two pattern instances per element. The
  registration pattern has already stored itself as `el["pattern-NAME"]`, so
  the real pattern refuses to initialize as already initialized. Destroying,
  lifecycle tracking and init events would have to be forwarded between the
  two instances.
- **A placeholder which constructs the real pattern** (chosen): the real
  class is instantiated with its own constructor, so fields, private fields,
  the static parser, the initialization order and the re-initialization
  guard work unchanged, and the implementation modules are ordinary
  `BasePattern` classes. The logic lives in one helper, so each registration
  module is a few lines of configuration.

## Consequences

- The eagerly loaded patterns chunk went from 206.9 KB to 129.1 KB minified
  (60.7 KB to 38.8 KB gzipped), measured with production builds before and
  after splitting. The split pattern implementations and their dynamic
  import lookup maps are no longer part of it. The entry points grow by about
  0.5 KB for the additional chunk map entries.
- Instantiating a registration module's class with `new` returns a Promise
  of the pattern instance, not the instance. Code which uses the result
  directly has to `await new Pattern(el)`.
  `events.await_pattern_init(new Pattern(el))` accepts the Promise. Code
  which only registers patterns or lets the registry instantiate them is not
  affected.
- A split pattern initializes after its implementation chunk is loaded,
  i.e. one network round trip later on first use. Patterns which already
  load a library dynamically now load two chunks in sequence.
- Breaking change for JavaScript users of split patterns: the default export
  of `NAME.js` is the placeholder class and `parser` is no longer exported
  there. Import `NAME--implementation.js` instead.
- Bundles importing `NAME.js` for registration (e.g. Mockup's
  `patterns.js`) get the lazy loading without changes.
