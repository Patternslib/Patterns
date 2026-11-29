import Pattern from "./calendar--implementation";
import events from "../../core/events";
import registry from "../../core/registry";
import utils from "../../core/utils";

const mockFetch = () =>
    Promise.resolve({
        json: () =>
            Promise.resolve({
                items: [
                    {
                        title: "Event 1",
                        start: "2020-10-10T16:00:00Z",
                        end: "2020-10-10T18:00:00Z",
                    },
                    {
                        "title": "Event 2",
                        "start": "2020-10-12",
                        "end": "2020-10-12",
                        "@id": "./test_event.html",
                    },
                    {
                        "title": "Event 3",
                        "start": "2020-10-14",
                        "end": "2020-10-16",
                        "@id": "./test_event.html",
                        "url": "./@@test-event",
                    },
                ],
            }),
    });

describe("1 - Calendar tests", () => {
    beforeEach(() => {
        // create container
        const el = document.createElement("div");
        el.setAttribute("class", "root-element");
        el.innerHTML = `
          <div class="pat-calendar">
            <h1 class="cal-title">title</h1>
            <div class="cal-toolbar">
              <fieldset class="cal-nav">
                <button class="jump-prev" title="Back" type="button">&lt;</button>
                <button class="jump-today" title="Today" type="button">Today</button>
                <button class="jump-next" title="Forward" type="button">&gt;</button>
              </fieldset>
              <fieldset class="cal-views">
                <button class="view-month" type="button">Month</button>
                <button class="view-week" type="button">Week</button>
                <button class="view-day" type="button">Day</button>
              </fieldset>
              <fieldset class="cal-timezone">
                <select name="timezone" class="timezone">
                  <option value="Africa/Dakar">(GMT+00:00) Dakar, Monrovia, Reykjavik</option>
                  <option value="Europe/London">(GMT+00:00) Greenwich Mean Time : Dublin, Edinburgh, Lisbon, London</option>
                  <option value="Europe/Berlin" selected="selected">(GMT+01:00) Amsterdam, Berlin, Bern, Rome, Stockholm, Vienna</option>
                  <option value="Europe/Athens">(GMT+02:00) Athens, Bucharest, Istanbul</option>
                  <option value="Europe/Moscow">(GMT+03:00) Moscow, St. Petersburg, Volgograd</option>
                </select>
              </fieldset>
            </div>
          </div>
        `;
        document.body.appendChild(el);
    });

    afterEach(() => {
        // remove container
        document.body.removeChild(document.querySelector(".root-element"));

        // reset query string
        history.replaceState(null, null, "?"); // empty string doesn't reset, so "?"...
    });

    it("Initializes correctly", async () => {
        const el = document.querySelector(".pat-calendar");
        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.
        expect(el.querySelector(".pat-calendar__fc")).toBeTruthy();
        expect(el.querySelector(".pat-calendar__fc").innerHTML).toBeTruthy();
    });

    it("Initializes with the default dayGridMonth view", async () => {
        const el = document.querySelector(".pat-calendar");
        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeTruthy();
    });

    it("Initializes with the timeGridWeek view when configured", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute("data-pat-calendar", "initial-view: agendaWeek");
        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeTruthy();
    });

    it("Initializes with the timeGridDay view when configured", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute("data-pat-calendar", "initial-view: agendaDay");
        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.
        expect(el.querySelector(".fc-timeGridDay-view")).toBeTruthy();
    });

    it("Uses 24h time format by default", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            `lang: en; initial-date: 2020-10-10; timezone: Europe/Berlin; url: ./test.json;`
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(
            document.querySelector(".event-source--1 .fc-event-time").textContent
        ).toBe("18");

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Uses 24h time format also with invalid configuration", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            `lang: en; time-format: h(:mm)t; initial-date: 2020-10-10; timezone: Europe/Berlin; url: ./test.json;`
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(
            document.querySelector(".event-source--1 .fc-event-time").textContent
        ).toBe("18");

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Uses 12h time format if configured", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            `lang: en; time-format: 12h; initial-date: 2020-10-10; timezone: Europe/Berlin; url: ./test.json;`
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(
            document.querySelector(".event-source--1 .fc-event-time").textContent
        ).toBe("6p");

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Updates title according to display", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2000-10-10; initial-view: month"
        );

        const title_el = el.querySelector(".cal-title");
        let title = title_el.innerHTML;

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        el.querySelector(".view-week").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        el.querySelector(".view-day").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        el.querySelector(".view-month").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        el.querySelector(".jump-next").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        el.querySelector(".jump-prev").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        el.querySelector(".jump-today").click();
        expect(title_el.innerHTML === title).toBeFalsy();
    });

    it("Changes views when clicked", async () => {
        const el = document.querySelector(".pat-calendar");
        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        el.querySelector(".view-week").click();
        expect(el.querySelector(".view-week.active")).toBeTruthy();
        expect(el.querySelector(".view-day.active")).toBeFalsy();
        expect(el.querySelector(".view-month.active")).toBeFalsy();
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeTruthy();
        expect(el.querySelector(".fc-timeGridDay-view")).toBeFalsy();

        el.querySelector(".view-day").click();
        expect(el.querySelector(".view-week.active")).toBeFalsy();
        expect(el.querySelector(".view-day.active")).toBeTruthy();
        expect(el.querySelector(".view-month.active")).toBeFalsy();
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridDay-view")).toBeTruthy();

        el.querySelector(".view-month").click();
        expect(el.querySelector(".view-week.active")).toBeFalsy();
        expect(el.querySelector(".view-day.active")).toBeFalsy();
        expect(el.querySelector(".view-month.active")).toBeTruthy();
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeTruthy();
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridDay-view")).toBeFalsy();
    });

    it("Loads initial date and navigates for/backwards", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2000-10-10; initial-view: month"
        );
        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(el.querySelector("*[data-date='2000-10-10']")).toBeTruthy();

        el.querySelector(".jump-next").click();
        expect(el.querySelector("*[data-date='2000-11-10']")).toBeTruthy();

        el.querySelector(".jump-prev").click();
        expect(el.querySelector("*[data-date='2000-10-10']")).toBeTruthy();

        let date = new Date();
        date = date.toISOString().split("T")[0];
        el.querySelector(".jump-today").click();
        expect(el.querySelector(`*[data-date='${date}']`)).toBeTruthy();
    });

    it("Loads events from a JSON feed", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2020-10-10; url: ./test.json;"
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        let titles = [...el.querySelectorAll(".fc-event-title")].map(
            (it) => it.innerHTML
        );

        expect(titles.includes("Event 1")).toBeTruthy();
        expect(titles.includes("Event 2")).toBeTruthy();
        expect(titles.includes("Event 3")).toBeTruthy();

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Loads events and does not set the href if not present", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2020-10-10; url: ./test.json;"
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        const events = [...document.querySelectorAll(".fc-event-title")];

        const event1 = events.filter((it) => it.textContent === "Event 1")[0].closest(".fc-event"); // prettier-ignore
        const event2 = events.filter((it) => it.textContent === "Event 2")[0].closest(".fc-event"); // prettier-ignore
        const event3 = events.filter((it) => it.textContent === "Event 3")[0].closest(".fc-event"); // prettier-ignore

        expect(event1.href).toBeFalsy();
        expect(event2.href).toBe("http://localhost/test_event.html");
        expect(event3.href).toBe("http://localhost/@@test-event");

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Loads events and initializes them with pat-inject and pat-switch", async () => {
        // pat-inject is only set if event has a url.
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            `initial-date: 2020-10-10;
            url: ./test.json;
            pat-inject-target: #event-info;
            pat-inject-source: #document-body;
            pat-switch-selector: #event-info;
            pat-switch-remove: event-info--inactive;
            pat-switch-add: event-info--active`
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        const events = [...document.querySelectorAll(".fc-event-title")];

        const event1 = events.filter((it) => it.textContent === "Event 1")[0].closest(".fc-event"); // prettier-ignore
        const event2 = events.filter((it) => it.textContent === "Event 2")[0].closest(".fc-event"); // prettier-ignore
        const event3 = events.filter((it) => it.textContent === "Event 3")[0].closest(".fc-event"); // prettier-ignore

        expect(event1.classList.contains("pat-inject")).toBe(false);
        expect(event1.classList.contains("pat-switch")).toBe(true);
        expect(event1.hasAttribute("data-pat-inject")).toBe(false);
        expect(event1.getAttribute("data-pat-switch")).toBe("selector: #event-info; add: event-info--active; remove: event-info--inactive"); // prettier-ignore

        expect(event2.classList.contains("pat-inject")).toBe(true);
        expect(event2.classList.contains("pat-switch")).toBe(true);
        expect(event2.getAttribute("data-pat-inject")).toBe("target: #event-info; source: #document-body"); // prettier-ignore
        expect(event2.getAttribute("data-pat-switch")).toBe("selector: #event-info; add: event-info--active; remove: event-info--inactive"); // prettier-ignore

        expect(event3.classList.contains("pat-inject")).toBe(true);
        expect(event3.classList.contains("pat-switch")).toBe(true);
        expect(event3.getAttribute("data-pat-inject")).toBe("target: #event-info; source: #document-body"); // prettier-ignore
        expect(event3.getAttribute("data-pat-switch")).toBe("selector: #event-info; add: event-info--active; remove: event-info--inactive"); // prettier-ignore

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Loads events and initializes them with pat-modal", async () => {
        // pat-inject is only set if event has a url.
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            `initial-date: 2020-10-10;
              url: ./test.json;
              pat-modal-class: a b c;
            `
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        const events = [...document.querySelectorAll(".fc-event-title")];

        const event1 = events.filter((it) => it.textContent === "Event 1")[0].closest(".fc-event"); // prettier-ignore
        const event2 = events.filter((it) => it.textContent === "Event 2")[0].closest(".fc-event"); // prettier-ignore
        const event3 = events.filter((it) => it.textContent === "Event 3")[0].closest(".fc-event"); // prettier-ignore

        expect(event1.classList.contains("pat-modal")).toBe(false);
        expect(event1.hasAttribute("data-pat-modal")).toBe(false);

        expect(event2.classList.contains("pat-modal")).toBe(true);
        expect(event2.getAttribute("data-pat-modal")).toBe("class: a b c");

        expect(event3.classList.contains("pat-modal")).toBe(true);
        expect(event3.getAttribute("data-pat-modal")).toBe("class: a b c");

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Loads events and initializes them with pat-tooltip", async () => {
        // pat-inject is only set if event has a url.
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            `initial-date: 2020-10-10;
              url: ./test.json;
              pat-tooltip-source: ajax;
            `
        );

        global.fetch = jest.fn().mockImplementation(mockFetch);

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        const events = [...document.querySelectorAll(".fc-event-title")];

        const event1 = events.filter((it) => it.textContent === "Event 1")[0].closest(".fc-event"); // prettier-ignore
        const event2 = events.filter((it) => it.textContent === "Event 2")[0].closest(".fc-event"); // prettier-ignore
        const event3 = events.filter((it) => it.textContent === "Event 3")[0].closest(".fc-event"); // prettier-ignore

        expect(event1.classList.contains("pat-tooltip")).toBe(false);
        expect(event1.hasAttribute("data-pat-tooltip")).toBe(false);

        expect(event2.classList.contains("pat-tooltip")).toBe(true);
        expect(event2.getAttribute("data-pat-tooltip")).toBe("source: ajax");

        expect(event3.classList.contains("pat-tooltip")).toBe(true);
        expect(event3.getAttribute("data-pat-tooltip")).toBe("source: ajax");

        global.fetch.mockClear();
        delete global.fetch;
    });

    it("Loads correct date if set in query string", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute("data-pat-calendar", "timezone: Europe/Berlin");
        window.history.replaceState(
            null,
            null,
            "?date=2020-02-29T23%3A00%3A00.000Z&view=dayGridMonth"
        );
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const title_el = el.querySelector(".cal-title");
        expect(title_el.innerHTML).toEqual("March 2020");
    });

    it("Loads correct locale if set", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute("data-pat-calendar", "initial-date: 2020-03-01; lang: de");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const title_el = el.querySelector(".cal-title");
        expect(title_el.innerHTML).toEqual("März 2020");
    });

    it("Loads correct locale if set in parent container", async () => {
        // Set language on .root-element container
        document.querySelector(".root-element").setAttribute("lang", "de");
        const el = document.querySelector(".pat-calendar");
        el.setAttribute("data-pat-calendar", "initial-date: 2020-03-01");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const title_el = el.querySelector(".cal-title");
        expect(title_el.innerHTML).toEqual("März 2020");
    });

    it("Falls back to English if no locale exists for the language", async () => {
        const el = document.querySelector(".pat-calendar");
        // There is only zh-cn and zh-tw, but the language is cut to 2 letters.
        el.setAttribute("data-pat-calendar", "initial-date: 2020-03-01; lang: zh");
        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        const title_el = el.querySelector(".cal-title");
        expect(title_el.innerHTML).toEqual("March 2020");
    });
});

describe("2 - Calendar tests with calendar controls outside pat-calendar", () => {
    beforeEach(() => {
        // create container
        const el = document.createElement("div");
        el.setAttribute("class", "root-element");
        el.innerHTML = `
          <div class="calendar-controls">
              <h1 class="cal-title">title</h1>
              <div class="cal-toolbar">
                <fieldset class="cal-nav">
                  <button class="jump-prev" title="Back" type="button">&lt;</button>
                  <button class="jump-today" title="Today" type="button">Today</button>
                  <button class="jump-next" title="Forward" type="button">&gt;</button>
                </fieldset>
                <fieldset class="cal-views">
                  <button class="view-month" type="button">Month</button>
                  <button class="view-week" type="button">Week</button>
                  <button class="view-day" type="button">Day</button>
                </fieldset>
              </div>
          </div>

          <div class="pat-calendar"></div>
        `;
        document.body.appendChild(el);
    });

    afterEach(() => {
        // remove container
        document.body.removeChild(document.querySelector(".root-element"));

        // reset query string
        history.replaceState(null, null, "?"); // empty string doesn't reset, so "?"...
    });

    it("2.1 - Updates title according to display", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2000-10-10; initial-view: month; calendar-controls: .calendar-controls"
        );

        const title_el = document.querySelector(".cal-title");
        let title = title_el.innerHTML;

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".view-week").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".view-day").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".view-month").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".jump-next").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".jump-prev").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".jump-today").click();
        expect(title_el.innerHTML === title).toBeFalsy();
    });

    it("2.2 - Changes views when clicked", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute("data-pat-calendar", "calendar-controls: .calendar-controls");

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        document.querySelector(".view-week").click();
        expect(document.querySelector(".view-week.active")).toBeTruthy();
        expect(document.querySelector(".view-day.active")).toBeFalsy();
        expect(document.querySelector(".view-month.active")).toBeFalsy();
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeTruthy();
        expect(el.querySelector(".fc-timeGridDay-view")).toBeFalsy();

        document.querySelector(".view-day").click();
        expect(document.querySelector(".view-week.active")).toBeFalsy();
        expect(document.querySelector(".view-day.active")).toBeTruthy();
        expect(document.querySelector(".view-month.active")).toBeFalsy();
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridDay-view")).toBeTruthy();

        document.querySelector(".view-month").click();
        expect(document.querySelector(".view-week.active")).toBeFalsy();
        expect(document.querySelector(".view-day.active")).toBeFalsy();
        expect(document.querySelector(".view-month.active")).toBeTruthy();
        expect(el.querySelector(".fc-dayGridMonth-view")).toBeTruthy();
        expect(el.querySelector(".fc-timeGridWeek-view")).toBeFalsy();
        expect(el.querySelector(".fc-timeGridDay-view")).toBeFalsy();
    });
    it("2.3 - Removes the control listeners and the calendar on destroy.", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2000-10-10; initial-view: month; calendar-controls: .calendar-controls"
        );

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);
        const calendar = instance.calendar;
        expect(calendar).toBeTruthy();
        const spy_destroy = jest.spyOn(calendar, "destroy");
        const spy_change_view = jest.spyOn(calendar, "changeView");

        document.querySelector(".view-week").click();
        expect(spy_change_view).toHaveBeenCalledTimes(1);

        // Removing the pattern element destroys the pattern.
        el.remove();
        await utils.timeout(1); // destroy is async - wait for it.

        expect(instance.destroyed).toBe(true);
        expect(spy_destroy).toHaveBeenCalledTimes(1);
        expect(instance.calendar).toBe(null);

        // The controls outside of the pattern element are not handled anymore.
        document.querySelector(".view-day").click();
        expect(spy_change_view).toHaveBeenCalledTimes(1);
    });
});

describe("3 - Calendar tests with calendar controls outside pat-calendar but title within", () => {
    beforeEach(() => {
        // create container
        const el = document.createElement("div");
        el.setAttribute("class", "root-element");
        el.innerHTML = `
          <div class="calendar-controls">
              <div class="cal-toolbar">
                <fieldset class="cal-nav">
                  <button class="jump-prev" title="Back" type="button">&lt;</button>
                  <button class="jump-today" title="Today" type="button">Today</button>
                  <button class="jump-next" title="Forward" type="button">&gt;</button>
                </fieldset>
                <fieldset class="cal-views">
                  <button class="view-month" type="button">Month</button>
                  <button class="view-week" type="button">Week</button>
                  <button class="view-day" type="button">Day</button>
                </fieldset>
              </div>
          </div>

          <div class="pat-calendar">
              <h1 class="cal-title">title</h1>
          </div>
        `;
        document.body.appendChild(el);
    });

    afterEach(() => {
        // remove container
        document.body.removeChild(document.querySelector(".root-element"));

        // reset query string
        history.replaceState(null, null, "?"); // empty string doesn't reset, so "?"...
    });

    it("3.1 - Updates title according to display", async () => {
        const el = document.querySelector(".pat-calendar");
        el.setAttribute(
            "data-pat-calendar",
            "initial-date: 2000-10-10; initial-view: month; calendar-controls: .calendar-controls"
        );

        const title_el = document.querySelector(".cal-title");
        let title = title_el.innerHTML;

        registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".view-week").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".view-day").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".view-month").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".jump-next").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".jump-prev").click();
        expect(title_el.innerHTML === title).toBeFalsy();

        title = title_el.innerHTML;
        document.querySelector(".jump-today").click();
        expect(title_el.innerHTML === title).toBeFalsy();
    });
});
