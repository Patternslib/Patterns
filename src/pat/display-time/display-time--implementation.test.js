import Pattern from "./display-time--implementation";
import events from "../../core/events";
import utils from "../../core/utils";
import tzmock from "timezone-mock";

describe("pat-display-time tests", () => {
    beforeEach(function () {
        tzmock.register("US/Pacific");
    });

    afterEach(function () {
        tzmock.unregister();
        document.body.innerHTML = "";
    });

    it("default", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2021-04-22T10:00Z">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("Thu Apr 22 2021 03:00:00 GMT-0700");
    });

    it("Example setting the output format explicitly", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2021-04-22T10:00Z"
              data-pat-display-time="output-format: MMMM dddd Do YYYY, h:mm:ss a">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("April Thursday 22nd 2021, 3:00:00 am");
    });

    it("Example setting the output format explicitly in German", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2021-04-22T23:00Z"
              data-pat-display-time="output-format: MMMM dddd Do YYYY, h:mm:ss; locale: de">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("April Donnerstag 22. 2021, 4:00:00");
    });

    it("Keeps the locale of each instance when formatting again.", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              id="de"
              datetime="2021-04-22T23:00Z"
              data-pat-display-time="output-format: MMMM dddd; locale: de">
          </time>
          <time
              class="pat-display-time"
              id="en"
              datetime="2021-04-22T23:00Z"
              data-pat-display-time="output-format: MMMM dddd; locale: en">
          </time>
        `;
        const el_de = document.querySelector("#de");
        const el_en = document.querySelector("#en");

        const instance_de = new Pattern(el_de);
        await events.await_pattern_init(instance_de);
        const instance_en = new Pattern(el_en);
        await events.await_pattern_init(instance_en);

        // Format again, e.g. after the datetime attribute has changed.
        el_de.setAttribute("datetime", "2021-05-22T23:00Z");
        instance_de.format();
        el_en.setAttribute("datetime", "2021-05-22T23:00Z");
        instance_en.format();

        expect(el_de.textContent).toBe("Mai Samstag");
        expect(el_en.textContent).toBe("May Saturday");
    });

    it("Example setting the output format explicitly in German using the lang attribute", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2021-04-22T23:00Z"
              lang="de"
              data-pat-display-time="output-format: MMMM dddd Do YYYY, h:mm:ss">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("April Donnerstag 22. 2021, 4:00:00");
    });

    it("Example setting the output format in German due containment in German container", async () => {
        document.body.innerHTML = `
          <section lang="de">
              <time
                  class="pat-display-time"
                  datetime="2021-04-22T23:00Z"
                  data-pat-display-time="output-format: MMMM dddd Do YYYY, h:mm:ss">
              </time>
          </section>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("April Donnerstag 22. 2021, 4:00:00");
    });

    it("Output formatted as local", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2021-04-22T10:00Z"
              data-pat-display-time="output-format: L">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("04/22/2021");
    });
    it("Output formatted as 'from now'", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2000-04-22T10:00Z"
              data-pat-display-time="from-now: true">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent.indexOf("years ago") >= 0).toBe(true);
    });
    it("Output formatted as 'from now' with no suffix", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2000-04-22T10:00Z"
              data-pat-display-time="from-now: true; no-suffix: true">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent.indexOf("years") >= 0).toBe(true);
        expect(el.textContent.indexOf("years ago") === -1).toBe(true);
    });
    it("Output formatted as 'from now' with no suffix in german", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2000-04-22T10:00Z"
              data-pat-display-time="from-now: true; no-suffix: true; locale: de">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent.indexOf("Jahre") >= 0).toBe(true);
    });

    it("Output formatted as 'from now' with no suffix in german using the lang attribute", async () => {
        document.body.innerHTML = `
          <time
              class="pat-display-time"
              datetime="2000-04-22T10:00Z"
              lang="de"
              data-pat-display-time="from-now: true; no-suffix: true">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent.indexOf("Jahre") >= 0).toBe(true);
    });

    it("Formating empty datetime clears the display.", async () => {
        document.body.innerHTML = `
          <time class="pat-display-time">
          </time>
        `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("");
    });
});

describe("from-now (relative date) with date only dates", () => {
    afterEach(function () {
        document.body.innerHTML = "";
    });

    it("3.1 - Today", async () => {
        const date = new Date();
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("today");
    });

    it("3.2 - Tomorrow", async () => {
        const date = new Date();
        date.setDate(date.getDate() + 1);
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("tomorrow");
    });

    it("3.3 - Yesterday", async () => {
        const date = new Date();
        date.setDate(date.getDate() - 1);
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("yesterday");
    });

    it("3.4 - Next week", async () => {
        const date = new Date(); // Use the system date.
        date.setDate(date.getDate() + 4);
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        // Match any of these as we did not mock the system date.
        expect(el.textContent).toMatch(
            /Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/
        );
    });

    it("3.5 - Last week", async () => {
        const date = new Date(); // Use the system date.
        date.setDate(date.getDate() - 4);
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        // Match any of these as we did not mock the system date.
        expect(el.textContent).toBe("4 days ago");
    });

    it("3.6 - 10 days in the future", async () => {
        const date = new Date();
        date.setDate(date.getDate() + 10);
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("in 10 days");
    });

    it("3.7 - 10 days in the past", async () => {
        const date = new Date();
        date.setDate(date.getDate() - 10);
        const iso_date = utils.localized_isodate(date);

        document.body.innerHTML = `
              <time
                  class="pat-display-time"
                  datetime="${iso_date}"
                  data-pat-display-time="from-now: true">
              </time>
            `;
        const el = document.querySelector(".pat-display-time");

        const instance = new Pattern(el);
        await events.await_pattern_init(instance);

        expect(el.textContent).toBe("10 days ago");
    });
});
