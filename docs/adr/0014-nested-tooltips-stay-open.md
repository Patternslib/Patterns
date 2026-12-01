# 0014 Nested tooltips keep their outer tooltip open

Status: Accepted (2026-12-01)

## Context

A tooltip can contain the trigger of another tooltip, e.g. a "Share" submenu
in a context menu. By default pat-tooltip appends the popper to the body, so
the inner popper is not a DOM child of the outer popper. Tippy only treats a
press within its own popper as an inside press and does not recognize the
inner popper as nested. Every `mousedown` in the inner tooltip, including a
right-click, hides the outer tooltip.

Since ADR 0002, hiding an ajax tooltip destroys the patterns in its content.
This destroys the inner tooltip and removes its popper on `mousedown`, before
the `click` and `contextmenu` events. Links in the inner tooltip could not be
followed and the context menu of the browser could not be used for them.
Before, the inner tooltip survived in an orphaned state, which happened to
keep the links working.

## Decision

pat-tooltip does not hide on an outside press, if the pressed element is in
the popper of a tooltip which was opened from within its own popper - directly
or via further nested tooltips.

-   Tippy's `onClickOutside` hook records the pressed element. It is only
    valid for the current event.
-   `_onHide` returns `false`, which cancels hiding in Tippy, if that element
    is in a nested tooltip. Nesting is detected by following the chain of
    `popper._tippy.reference` elements up to the own popper.

## Consequences

-   Users can interact with nested tooltips, including right-clicking links,
    while the outer tooltip stays open.
-   A press outside of all tooltips closes the whole chain, the outer one
    destroys the inner one as per ADR 0002.
-   When an inner tooltip closes itself, e.g. via `close-panel`, the outer
    tooltip stays open. Before ADR 0002 it was already hidden by the press.
