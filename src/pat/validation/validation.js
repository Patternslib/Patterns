// Patterns validate - Form vlidation
import "../../core/polyfills"; // SubmitEvent.submitter for Safari < 15.4 and jsDOM
import { BasePattern } from "../../core/basepattern";
import Parser from "../../core/parser";
import dom from "../../core/dom";
import logging from "../../core/logging";
import utils from "../../core/utils";
import registry from "../../core/registry";

const logger = logging.getLogger("pat-validation");

export const parser = new Parser("validation");
parser.addArgument("disable-selector", "[type=submit], button:not([type=button])"); // Elements which must be disabled if there are errors
parser.addArgument("message-date", ""); // "This value must be a valid date"
parser.addArgument("message-datetime", ""); // "This value must be a valid date and time"
parser.addArgument("message-email", ""); // "This value must be a valid email address"
parser.addArgument("message-max", ""); // "This value must be less than or equal to %{count}"
parser.addArgument("message-min", ""); // "This value must be greater than or equal to %{count}"
parser.addArgument("message-number", ""); // "This value must be a number"
parser.addArgument("message-required", ""); // "This field is required"
parser.addArgument("message-equality", "is not equal to %{attribute}.");
parser.addArgument(
    "message-min-values",
    "You need to select at least %{count} item(s).",
);
parser.addArgument("message-max-values", "You need to select at most %{count} item(s).");
parser.addArgument("not-after", null);
parser.addArgument("not-before", null);
parser.addArgument("equality", null);
parser.addArgument("min-values", null);
parser.addArgument("max-values", null);
parser.addArgument("delay", 100); // Delay before validation is done to avoid validating while typing.

// Aliases
parser.addAlias("message-integer", "message-number");

// The own error of an input - the error message node and the custom error
// message.
const KEY_ERROR_EL = "__patternslib__input__error__el";
const KEY_ERROR_MSG = "__patternslib__input__error__msg";
// The error of the group of inputs with the same name - e.g. min-values,
// max-values or a required radio group. Shared between all inputs of the
// group. The message is ``null`` if the group is valid.
const KEY_GROUP_ERROR_EL = "__patternslib__input__group__error__el";
const KEY_GROUP_ERROR_MSG = "__patternslib__input__group__error__msg";

class Pattern extends BasePattern {
    static name = "validation";
    static trigger = "form.pat-validation";
    static parser = parser;

    // Initialize pat-validation early.
    // We need to prevent other patterns from reacting to submit events if form
    // validation fails (e.g. pat-inject).
    static order = 100;

    init() {
        // The element is the form - make it clearer in the code what we're
        // referring to.
        this.form = this.el;

        this.add_event_listener(
            this.form,
            "submit",
            "submit",
            async (event) => {
                // On submit, check all.
                // Immediate, non-debounced check with submit. Otherwise submit
                // is not cancelable.
                await this.validate_all(event);
            },
            // Make sure this event handler is run early, in the capturing
            // phase in order to be able to cancel later non-capturing submit
            // events.
            { capture: true },
        );

        // Input debouncer map:
        // - key: input element
        // - value: debouncer function
        // 1) We want do debounce the validation checks to avoid validating
        //    while typing.
        // 2) We want to debounce the input events individually, so that we can
        //    do multiple checks in parallel and show multiple errors at once.
        // A WeakMap does not keep inputs alive which were removed from the
        // form.
        const input_debouncer_map = new WeakMap();
        const debounce_filter = (e) => {
            const input = e.target;
            if (input?.form !== this.form || !this.inputs.includes(input)) {
                // Ignore events from other forms or from elements which are
                // not inputs.
                return;
            }

            if (!input_debouncer_map.has(input)) {
                // Create a new cancelable debouncer for this input.
                input_debouncer_map.set(
                    input,
                    utils.debounce((e) => {
                        logger.debug("Checking input for event", input, e);
                        this.check_input({ input: input, event: e });
                    }, this.options.delay),
                );
            }

            // Get the debouncer for this input.
            const debouncer = input_debouncer_map.get(input);
            // Debounce the validation check.
            debouncer(e);
        };

        this.add_event_listener(document, "input", "input--validator", debounce_filter);

        this.add_event_listener(
            document,
            "change",
            "change--validator",
            debounce_filter,
        );

        this.add_event_listener(
            document,
            "focusout",
            "focusout--validator",
            debounce_filter,
        );

        // Set ``novalidate`` attribute to disable the browser's validation
        // bubbles but not disable the validation API.
        this.form.setAttribute("novalidate", "");
    }

    get inputs() {
        // Return all inputs elements
        return [...this.form.elements].filter((input) =>
            input.matches("input[name], select[name], textarea[name]"),
        );
    }

    get disableables() {
        // Return all elements, which should be disabled when there are errors.
        return [...this.form.elements].filter((input) =>
            input.matches(this.options.disableSelector),
        );
    }

    siblings(input) {
        // Get all siblings of an input with the same name, including the
        // input itself.
        if (!input.name) {
            return [input];
        }
        // Use the form's named lookup instead of filtering all form
        // elements. It returns the elements with this name or id - also
        // those outside the form which are associated via the ``form``
        // attribute - as a single element or a ``RadioNodeList``.
        const named = this.form.elements.namedItem(input.name);
        const candidates = named instanceof Element ? [named] : [...(named || [])];
        return candidates.filter(
            (_input) =>
                _input.name === input.name &&
                _input.matches("input[name], select[name], textarea[name]"),
        );
    }

    async validate_all(event) {
        // Check all inputs.
        for (const input of this.inputs) {
            await this.check_input({ input: input, event: event, stop: true });
        }
    }

    async check_input({
        input, // Input to check.
        event = null, // Optional event which triggered the check.
        stop = false, // Stop flag to avoid infinite loops. Will not check dependent inputs.
    }) {
        if (input.disabled) {
            // No need to check disabled inputs.
            return;
        }

        // In any case, clear the own error of the input first. Also clear the
        // group error from the validity state while checking, so that the
        // checks below only see the native and the own errors. The group
        // error is re-applied in ``check_group``.
        // Do not touch the other inputs with the same name. They keep their
        // own errors.
        input[KEY_ERROR_MSG] = "";
        input.setCustomValidity("");
        const validity_state = input.validity;

        if (event?.submitter?.hasAttribute("formnovalidate")) {
            // Do not check when a button with ``formnovalidate`` was used.
            this.apply_validity(input);
            return;
        }

        logger.debug(`validity_state: `, validity_state);

        const input_options = parser.parse(input);

        if (validity_state.valid) {
            // Custom error cases or no invalid state.

            if (
                input_options.equality &&
                this.inputs.find((_input) => _input.name === input_options.equality)
                    ?.value !== input.value
            ) {
                const message =
                    input_options.message.equality ||
                    `The value is not equal to %{attribute}`;
                this.set_error({
                    input: input,
                    msg: message,
                    attribute: input_options.equality,
                });
            }

            if (
                !validity_state.customError && // No error from previous checks.
                (input_options.not.after || input_options.not.before)
            ) {
                const msg = input_options.message.date || input_options.message.datetime;
                const msg_default_not_before = "The date must be after %{attribute}";
                const msg_default_not_after = "The date must be before %{attribute}";

                let not_after;
                let not_after_el;
                if (input_options.not.after) {
                    if (utils.is_iso_date_time(input_options.not.after, true)) {
                        not_after = new Date(input_options.not.after);
                    } else {
                        // Handle value as selector
                        not_after_el = document.querySelector(input_options.not.after);
                        not_after = not_after_el?.value
                            ? new Date(not_after_el?.value)
                            : undefined;
                    }

                    // Use null if no valid date.
                    not_after = isNaN(not_after) ? null : not_after;
                }

                let not_before;
                let not_before_el;
                if (input_options.not.before) {
                    if (utils.is_iso_date_time(input_options.not.before, true)) {
                        not_before = new Date(input_options.not.before);
                    } else {
                        // Handle value as selector
                        not_before_el = document.querySelector(input_options.not.before);
                        not_before = not_before_el?.value
                            ? new Date(not_before_el?.value)
                            : undefined;
                    }

                    // Use null if no valid date.
                    not_before = isNaN(not_before) ? null : not_before;
                }

                if (
                    input.value &&
                    utils.is_iso_date_time(input.value, true) &&
                    !isNaN(new Date(input.value))
                ) {
                    // That's 1 valid date!
                    const date = new Date(input.value);

                    if (not_after && date > not_after) {
                        let msg_attr;
                        // Try to construct a meaningfull error message
                        if (!not_after_el && input_options.not.after) {
                            // fixed date case
                            msg_attr = input_options.not.after;
                        } else {
                            // Get the label + other text content within the
                            // label and replace all whitespace and newlines
                            // with a single space.
                            msg_attr = not_after_el?.labels?.[0]?.textContent.replace(
                                /\s\s+/g, // replace all whitespace
                                " ", // with a single space
                            );
                            msg_attr = msg_attr || not_after_el.name;
                        }
                        this.set_error({
                            input: input,
                            msg: msg || msg_default_not_after,
                            attribute: msg_attr.trim(),
                        });
                    } else if (not_before && date < not_before) {
                        let msg_attr;
                        // Try to construct a meaningfull error message
                        if (!not_before_el && input_options.not.before) {
                            // fixed date case
                            msg_attr = input_options.not.before;
                        } else {
                            // Get the label + other text content within the
                            // label and replace all whitespace and newlines
                            // with a single space.
                            msg_attr = not_before_el?.labels?.[0]?.textContent.replace(
                                /\s\s+/g, // replace all whitespace
                                " ", // with a single space
                            );
                            msg_attr = msg_attr || not_before_el.name;
                        }
                        this.set_error({
                            input: input,
                            msg: msg || msg_default_not_before,
                            attribute: msg_attr.trim(),
                        });
                    }
                }

                // always check the other input to clear/set errors
                // do not re-check when stop is set to avoid infinite loops
                if (!stop && not_after_el) {
                    logger.debug("Check `not-after` input.", not_after_el);
                    await this.check_input({ input: not_after_el, stop: true });
                }
                if (!stop && not_before_el) {
                    logger.debug("Check `no-before` input.", not_after_el);
                    await this.check_input({ input: not_before_el, stop: true });
                }
            }
        } else {
            // Default error cases with custom messages.

            if (input.type === "radio" && validity_state.valueMissing) {
                // A required radio group is a group error, handled in
                // ``check_group``.
            } else if (validity_state.valueMissing && input_options.message.required) {
                this.set_error({ input: input, msg: input_options.message.required });
            } else if (validity_state.rangeUnderflow && input_options.message.min) {
                this.set_error({
                    input: input,
                    msg: input_options.message.min,
                    min: input.getAttribute("min"),
                });
            } else if (validity_state.rangeOverflow && input_options.message.max) {
                this.set_error({
                    input: input,
                    msg: input_options.message.max,
                    max: input.getAttribute("max"),
                });
            } else if (
                (validity_state.badInput || validity_state.stepMismatch) &&
                input.type === "number" &&
                input_options.message.number
            ) {
                this.set_error({ input: input, msg: input_options.message.number });
            } else if (
                validity_state.typeMismatch &&
                input.type === "email" &&
                input_options.message.email
            ) {
                this.set_error({ input: input, msg: input_options.message.email });
            } else if (
                validity_state.rangeUnderflow &&
                input.type === "date" &&
                input_options.message.date
            ) {
                this.set_error({ input: input, msg: input_options.message.date });
            } else if (
                validity_state.rangeOverflow &&
                input.type === "date" &&
                input_options.message.date
            ) {
                this.set_error({ input: input, msg: input_options.message.date });
            } else if (
                validity_state.rangeUnderflow &&
                input.type === "datetime" &&
                input_options.message.datetime
            ) {
                this.set_error({ input: input, msg: input_options.message.datetime });
            } else if (
                validity_state.rangeOverflow &&
                input.type === "datetime" &&
                input_options.message.datetime
            ) {
                this.set_error({ input: input, msg: input_options.message.datetime });
            }
        }

        // The own error of the input - a custom error or a native error, but
        // not the native error of a required radio group, which is a group
        // error.
        // At this point the validity state does not include the group error.
        const own_invalid =
            !validity_state.valid &&
            (validity_state.customError ||
                !(input.type === "radio" && validity_state.valueMissing));

        // Check the group of inputs with the same name and apply the group
        // error to all of them.
        this.check_group(input);

        if (!validity_state.valid && event?.type === "submit") {
            // Do not submit in error case and prevent other handlers to take
            // action. Do this before any ``await``, otherwise the event
            // cannot be canceled anymore.
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
        }

        // Show or remove the error messages.
        if (own_invalid) {
            await this.render_error_message(input);
        } else {
            this.remove_error_message(input);
        }
        await this.render_group_error_message(input);

        if (validity_state.valid) {
            this.enable_disableables();
            this.emit_update("valid");
            return;
        }

        if (!input[KEY_ERROR_MSG]) {
            // ``set_error`` did not already emit the event.
            this.emit_update("invalid");
        }

        await this.disable_disableables();
    }

    check_group(input) {
        // Check the validation rules which apply to the group of inputs with
        // the same name: ``min-values``, ``max-values`` and a required radio
        // group. Any input of the group can do this check and gets the same
        // result.
        // Set the group error on all inputs of the group.
        const siblings = this.siblings(input);

        let group_msg = null; // null: valid.

        // Required radio group.
        // A radio group is invalid, if one radio is required and none is
        // checked.
        const radios = siblings.filter((_input) => _input.type === "radio");
        const required_radio = radios.find(
            (_input) => _input.required && !_input.disabled,
        );
        if (required_radio && !radios.some((_input) => _input.checked)) {
            group_msg =
                parser.parse(required_radio).message.required ||
                this.native_message(required_radio);
        }

        // min-values and max-values.
        // Use the options of the first input of the group which defines
        // them, so that it does not matter which input of the group is
        // checked.
        const group_options =
            group_msg === null &&
            [input, ...siblings]
                .map((_input) => parser.parse(_input))
                .find(
                    (options) =>
                        options.minValues !== null || options.maxValues !== null,
                );
        if (group_options) {
            const min_values =
                group_options.minValues === null
                    ? null
                    : parseInt(group_options.minValues, 10);
            const max_values =
                group_options.maxValues === null
                    ? null
                    : parseInt(group_options.maxValues, 10);

            let number_values = 0;
            for (const _input of siblings) {
                // Do not count inputs which the user cannot change -
                // hidden and disabled inputs, e.g. a hidden input which
                // submits a default value - and buttons.
                if (
                    _input.disabled ||
                    ["hidden", "submit", "button", "reset", "image"].includes(
                        _input.type,
                    )
                ) {
                    continue;
                }

                // Check if checkboxes or radios are checked ...
                if (_input.type === "checkbox" || _input.type === "radio") {
                    if (_input.checked) {
                        number_values++;
                    }
                    continue;
                }

                // Select, if select is selected.
                if (_input.tagName === "SELECT") {
                    number_values += _input.selectedOptions.length;
                    continue;
                }

                // For the rest a value must be set.
                if (_input.value === 0 || _input.value) {
                    number_values++;
                }
            }

            if (max_values !== null && number_values > max_values) {
                group_msg = this.format_message({
                    input,
                    msg: group_options.message["max-values"],
                    max: max_values,
                });
            }
            if (min_values !== null && number_values < min_values) {
                group_msg = this.format_message({
                    input,
                    msg: group_options.message["min-values"],
                    min: min_values,
                });
            }
        }

        for (const _input of siblings) {
            _input[KEY_GROUP_ERROR_MSG] = group_msg;
            this.apply_validity(_input);
        }
    }

    apply_validity(input) {
        // Set the custom validity of the input from its own error or - if
        // there is none - from the error of its group.
        input.setCustomValidity(
            input[KEY_ERROR_MSG] || input[KEY_GROUP_ERROR_MSG] || "",
        );
    }

    native_message(input) {
        // Get the browser's validation message of the input, without the
        // custom error.
        input.setCustomValidity("");
        const msg = input.validationMessage;
        this.apply_validity(input);
        return msg;
    }

    format_message({ input, msg, attribute = null, min = null, max = null }) {
        // Replace some variables, as like validate.js
        if (attribute) {
            msg = msg.replace(/%{attribute}/g, attribute);
        }
        if (min !== null) {
            msg = msg.replace(/%{count}/g, min);
        }
        if (max !== null) {
            msg = msg.replace(/%{count}/g, max);
        }
        msg = msg.replace(/%{value}/g, JSON.stringify(input.value));
        return msg;
    }

    set_error({
        input,
        msg,
        attribute = null,
        min = null,
        max = null,
        skip_event = false,
    }) {
        // Set the own error of the input. The other inputs with the same
        // name are not affected.
        msg = this.format_message({ input, msg, attribute, min, max });

        // Store the error message on the input.
        // Hidden inputs do not participate in validation but we need this
        // (e.g. styled date input).
        input[KEY_ERROR_MSG] = msg;
        this.apply_validity(input);

        if (!skip_event) {
            this.emit_update("invalid");
        }
    }

    remove_error({
        input,
        all_of_group = false,
        clear_state = true,
        skip_event = false,
    }) {
        // Remove the own error message and state of the input.
        // With ``all_of_group``, also remove the own errors of all inputs
        // with the same name and the group error.

        const inputs = all_of_group ? this.siblings(input) : [input];
        for (const _input of inputs) {
            if (clear_state) {
                _input[KEY_ERROR_MSG] = "";
                if (all_of_group) {
                    _input[KEY_GROUP_ERROR_MSG] = null;
                }
                this.apply_validity(_input);
            }
            this.remove_error_message(_input);
        }
        if (all_of_group) {
            this.remove_group_error_message(input);
        }

        this.enable_disableables();

        if (!skip_event) {
            this.emit_update("valid");
        }
    }

    remove_error_message(input) {
        // Remove the own error message node of the input.
        const error_node = input[KEY_ERROR_EL];
        input[KEY_ERROR_EL] = null;
        error_node?.remove();
    }

    remove_group_error_message(input) {
        // Remove the group error message node of the group of the input.
        for (const _input of this.siblings(input)) {
            const error_node = _input[KEY_GROUP_ERROR_EL];
            _input[KEY_GROUP_ERROR_EL] = null;
            error_node?.remove();
        }
    }

    async create_error_node(message) {
        // Create the validation error DOM node from the template.
        // Sanitize the validation message to keep malicious input from being
        // executed. Chrome includes the input value in it's browser validation
        // message. When placing that into the DOM, malicious input could get
        // executed within the web page context.
        const dompurify = (await import("dompurify")).default;
        const validation_message = dompurify.sanitize(message);
        return dom.create_from_string(this.error_template(validation_message))
            .firstChild;
    }

    async render_error_message(input) {
        // Show the own error message of the input after the input. If the
        // input is wrapped in a label, put the error message after the label.
        // Use the custom error message or the browser's validation message.
        const message = input[KEY_ERROR_MSG] || input.validationMessage;
        const error_node = await this.create_error_node(message);

        // Remove the old error message.
        this.remove_error_message(input);

        (input.closest("label") || input).after(error_node);
        input[KEY_ERROR_EL] = error_node;
    }

    async render_group_error_message(input) {
        // Show the group error message once, after the last input of the
        // group. Do not show it, if an input of the group shows its own
        // error - fix these first.
        const siblings = this.siblings(input);
        const group_msg = input[KEY_GROUP_ERROR_MSG];
        const show =
            group_msg !== null &&
            group_msg !== undefined &&
            !siblings.some((_input) => !!_input[KEY_ERROR_EL]);

        if (!show) {
            this.remove_group_error_message(input);
            return;
        }

        const error_node = await this.create_error_node(group_msg);

        // Remove the old group error message.
        this.remove_group_error_message(input);

        const last_input = siblings[siblings.length - 1];
        (last_input.closest("label") || last_input).after(error_node);
        for (const _input of siblings) {
            _input[KEY_GROUP_ERROR_EL] = error_node;
        }
    }

    async set_error_message(input) {
        // Show the own error message of the input and disable the
        // disableables.
        await this.render_error_message(input);
        await this.disable_disableables();
    }

    enable_disableables() {
        // Enable the disableables, if the form is valid.
        if (!this.form.checkValidity()) {
            return;
        }
        for (const _input of this.disableables) {
            if (_input.disabled) {
                _input.removeAttribute("disabled");
                _input.classList.remove("disabled");
            }
        }
    }

    async disable_disableables() {
        let did_disable = false;
        for (const _input of this.disableables) {
            // Disable for melements if they are not already disabled and which
            // do not have set the `formnovalidate` attribute, e.g.
            // `<button formnovalidate>cancel</button>`.
            if (!_input.disabled && !_input.formNoValidate) {
                did_disable = true;
                _input.setAttribute("disabled", "disabled");
                _input.classList.add("disabled");
                logger.debug("Disable element", _input);
            }
        }

        // Check the whole form when a form element (e.g. the submit button)
        // was disabled. We want to show the user all possible errors at once
        // and after the submit button is disabled there is no way for the user
        // to check the whole form at once.
        if (did_disable) {
            await this.validate_all();
        }
    }

    error_template(message) {
        // Template for the validation message
        return `<em class="validation warning message">${message}</em>`;
    }
}

registry.register(Pattern);

export default Pattern;
export { Pattern };
