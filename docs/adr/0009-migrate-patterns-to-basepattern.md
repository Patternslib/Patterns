# 0009 Migrate patterns to BasePattern

Status: Accepted (2026-11-29)

## Context

Most patterns were still based on the legacy `Base.extend` or were plain
objects with an `init($el)` function. Only part of them used the class based
`BasePattern`, which provides per-element instances, options parsing via a
static parser, instance scoped event listeners and automatic destroy when the
element is removed from the document (ADR 0001, 0004).

Legacy patterns never cleaned up: listeners on `document`/`window`,
observers, timers and third party instances (Pikaday, Select2, Slick,
Masonry, ...) stayed alive after their element was removed.

A class based implementation is also a precondition for loading pattern
implementations lazily, because a placeholder can then instantiate the real
class after loading it.

## Decision

Migrate all patterns of Patternslib and of the add-ons pat-shopping-cart,
pat-upload, pat-doclock and pat-tinymce to `BasePattern`, one commit per
pattern, following the pat-equaliser migration (3b43307e0):

- Options come from the static parser.
- Global listeners are instance scoped, third party instances, observers and
  timers are cleaned up in `destroy()`.
- `destroy()` does not undo DOM changes (deferred).
- jQuery listeners are kept where events are triggered via jQuery
  (`patterns-injected`, `pat-update`, ...), because native listeners don't
  receive them. They use a per-instance namespace and are removed on destroy.
- The HTML API stays the same. The JavaScript API changes: the default export
  is the class, the jQuery plugins and static `init` methods are gone. In
  Patternslib the commits are marked `tech`, because the pattern integration
  contract for designers is unchanged; the JavaScript API change is described
  in each commit message. In the add-ons they are marked `breaking`.

Not migrated:

- **pat-inject**: it is a shared service as well as a pattern (`execute`,
  `submitSubform`, `registerTypeHandler`, `init` are called by other
  patterns), has module level side effects which must run on page load
  (history handling, the `patterns-injected` rescan listener) and relies on a
  timing contract with pat-validation.
- **pat-ajax**: the transport service of pat-inject and pat-subform.
- **pat-focus, pat-legend**: transform-only patterns without per-element
  instances.
- **pat-grid**: CSS only.

## Consequences

- Patterns are destroyed when their element is removed and stop reacting to
  global events. Several leaks and long standing bugs found during the
  migration are fixed, as separate `fix` commits where they were separable.
- All patterns initialize asynchronously, one tick later than legacy
  patterns did. JavaScript code must wait with
  `events.await_pattern_init(instance)`.
- JavaScript users of the legacy APIs need to migrate to `new Pattern(el)`
  and instance methods. pat-modal: closing is now `close()`, `destroy()` only
  cleans up.
- The add-ons depend on @patternslib/patternslib 9.11.1, whose `BasePattern`
  has neither instance scoped listeners nor automatic destroy. They use
  `core/events` directly and benefit from automatic destroy once they update.
