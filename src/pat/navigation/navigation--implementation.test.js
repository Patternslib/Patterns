import "../inject/inject";
import Pattern from "./navigation--implementation";
import Registry from "../../core/registry";
import events, { event_listener_map } from "../../core/events";
import utils from "../../core/utils";

describe("1 - Navigation pattern tests", function () {
    beforeEach(function () {
        document.body.innerHTML = `
            <div id="page_wrapper">
                <article id="injection_content">test content</article>
                <div id="injection_area"></div>
                <ul class="pat-navigation nav1">
                    <li class="w1">
                        <a
                            href="#injection_content"
                            class="pat-inject a1"
                            data-pat-inject="target: #injection_area">link a1</a>
                        <ul class="nav11">
                            <li class="w11">
                                <a
                                    href="#injection_content"
                                    class="pat-inject a11"
                                    data-pat-inject="target: #injection_area">link a11</a>
                            </li>
                        </ul>
                    </li>
                </ul>
                <nav
                    class="pat-navigation nav2"
                    data-pat-navigation="item-wrapper: div; in-path-class: in-path; current-class: active">
                    <div class="w2">
                        <a
                            href="#injection_content"
                            class="pat-inject a2"
                            data-pat-inject="target: #injection_area">link a2</a>
                        <div class="w21">
                            <a
                                href="#injection_content"
                                class="pat-inject a21"
                                data-pat-inject="target: #injection_area">link a21</a>
                        </div>
                    </div>
                </nav>
            </div>
        `;
    });
    afterEach(function () {
        document.body.innerHTML = "";
    });

    it("Test 1: Test roundtrip", async () => {
        const injection_area = document.querySelector("#injection_area");

        const nav1 = document.querySelector(".nav1");
        const w1 = nav1.querySelector(".w1");
        const a1 = nav1.querySelector(".a1");
        const w11 = nav1.querySelector(".w11");
        const a11 = nav1.querySelector(".a11");

        const nav2 = document.querySelector(".nav2");
        const w2 = nav2.querySelector(".w2");
        const a2 = nav2.querySelector(".a2");
        const w21 = nav2.querySelector(".w21");
        const a21 = nav2.querySelector(".a21");

        Registry.scan("body");
        await utils.timeout(1); // wait a tick for async to settle.

        a1.click();
        await utils.timeout(1); // wait a tick for async to settle.

        expect(injection_area.textContent === "test content").toBeTruthy();
        expect(w1.classList.contains("current")).toBeTruthy();
        expect(w1.classList.contains("navigation-in-path")).toBeFalsy();
        expect(a1.classList.contains("current")).toBeTruthy();
        expect(a1.classList.contains("navigation-in-path")).toBeFalsy();
        expect(w11.classList.contains("current")).toBeFalsy();
        expect(w11.classList.contains("navigation-in-path")).toBeFalsy();
        expect(a11.classList.contains("current")).toBeFalsy();
        expect(a11.classList.contains("navigation-in-path")).toBeFalsy();

        injection_area.innerHTML = "";

        a11.click();
        await utils.timeout(1); // wait a tick for async to settle.

        expect(injection_area.textContent === "test content").toBeTruthy();
        expect(w1.classList.contains("current")).toBeFalsy();
        expect(w1.classList.contains("navigation-in-path")).toBeTruthy();
        expect(a1.classList.contains("current")).toBeFalsy();
        expect(a1.classList.contains("navigation-in-path")).toBeTruthy();
        expect(w11.classList.contains("current")).toBeTruthy();
        expect(w11.classList.contains("navigation-in-path")).toBeFalsy();
        expect(a11.classList.contains("current")).toBeTruthy();
        expect(a11.classList.contains("navigation-in-path")).toBeFalsy();

        injection_area.innerHTML = "";

        a2.click();
        await utils.timeout(1); // wait a tick for async to settle.

        expect(injection_area.textContent === "test content").toBeTruthy();
        expect(w2.classList.contains("active")).toBeTruthy();
        expect(w2.classList.contains("in-path")).toBeFalsy();
        expect(a2.classList.contains("active")).toBeTruthy();
        expect(a2.classList.contains("in-path")).toBeFalsy();
        expect(w21.classList.contains("active")).toBeFalsy();
        expect(w21.classList.contains("in-path")).toBeFalsy();
        expect(a21.classList.contains("active")).toBeFalsy();
        expect(a21.classList.contains("in-path")).toBeFalsy();

        injection_area.innerHTML = "";

        a21.click();
        await utils.timeout(1); // wait a tick for async to settle.

        expect(injection_area.textContent === "test content").toBeTruthy();
        expect(w2.classList.contains("active")).toBeFalsy();
        expect(w2.classList.contains("in-path")).toBeTruthy();
        expect(a2.classList.contains("active")).toBeFalsy();
        expect(a2.classList.contains("in-path")).toBeTruthy();
        expect(w21.classList.contains("active")).toBeTruthy();
        expect(w21.classList.contains("in-path")).toBeFalsy();
        expect(a21.classList.contains("active")).toBeTruthy();
        expect(a21.classList.contains("in-path")).toBeFalsy();
    });

    it("Test 2: Auto load current", async () => {
        const injection_area = document.querySelector("#injection_area");

        const nav2 = document.querySelector(".nav2");
        nav2.classList.add("navigation-load-current");

        const w2 = nav2.querySelector(".w2");
        const a2 = nav2.querySelector(".a2");
        const w21 = nav2.querySelector(".w21");
        const a21 = nav2.querySelector(".a21");
        a21.classList.add("active");

        Registry.scan("body");
        await utils.timeout(1); // wait a tick for async to settle.

        expect(injection_area.textContent === "test content").toBeTruthy();
        expect(w2.classList.contains("active")).toBeFalsy();
        expect(w2.classList.contains("in-path")).toBeTruthy();
        expect(a2.classList.contains("active")).toBeFalsy();
        expect(a2.classList.contains("in-path")).toBeTruthy();
        expect(w21.classList.contains("active")).toBeTruthy();
        expect(w21.classList.contains("in-path")).toBeFalsy();
        expect(a21.classList.contains("active")).toBeTruthy();
        expect(a21.classList.contains("in-path")).toBeFalsy();
    });
});

describe("2 - Navigation pattern tests - mark after navigation injection", function () {
    let _originalBaseUrl;

    beforeEach(() => {
        document.body.innerHTML = "";
        _originalBaseUrl = Pattern.prototype.base_url;
        Pattern.prototype.base_url = function () {
            return "https://patternslib.com/path/to/test";
        };
    });

    afterEach(() => {
        document.body.innerHTML = "";
        Pattern.prototype.base_url = _originalBaseUrl;
    });

    it("navigation roundtrip", async () => {
        document.body.innerHTML = `
          <div id="injected_nav">
            <div class="w1">
              <a href="/path/to" class="a1">link a1</a>
              <div class="w11">
                <a href="/path/to/test" class="a11">link a11</a>
              </div>
            </div>
          </div>
          <a
              href="#injected_nav"
              class="pat-inject load-nav"
              data-pat-inject="target: #injection_target">load navigation</a>
          <nav
              id="injection_target"
              class="pat-navigation nav"
              data-pat-navigation="item-wrapper: div">
          </nav>
        `;

        // Set portal URL directly on document body
        document.body.dataset.portalUrl = "https://patternslib.com";

        Registry.scan(document.body);
        await utils.timeout(1); // wait a tick for async to settle.

        const nav = document.querySelector("nav");
        const load_nav = document.querySelector(".load-nav");
        load_nav.click();

        await utils.timeout(1); // wait for MutationObserver

        const w1 = nav.querySelector(".w1");
        const a1 = nav.querySelector(".a1");
        const w11 = nav.querySelector(".w11");
        const a11 = nav.querySelector(".a11");

        expect(w1.classList.contains("current")).toBeFalsy();
        expect(w1.classList.contains("navigation-in-path")).toBeTruthy();
        expect(a1.classList.contains("current")).toBeFalsy();
        expect(a1.classList.contains("navigation-in-path")).toBeTruthy();
        expect(w11.classList.contains("current")).toBeTruthy();
        expect(w11.classList.contains("navigation-in-path")).toBeFalsy();
        expect(a11.classList.contains("current")).toBeTruthy();
        expect(a11.classList.contains("navigation-in-path")).toBeFalsy();
    });
});

describe("3 - Navigation pattern tests - Mark items based on URL", () => {
    let _originalBaseUrl;

    beforeEach(() => {
        document.body.innerHTML = "";
        _originalBaseUrl = Pattern.prototype.base_url;
        Pattern.prototype.base_url = function () {
            return "https://patternslib.com/";
        };
    });

    afterEach(() => {
        Pattern.prototype.base_url = _originalBaseUrl;
    });

    it("navigation roundtrip", async () => {
        document.body.innerHTML = `
          <nav class="pat-navigation"
               data-pat-navigation="in-path-class: inPath">
            <ul>
              <li>
                <a href="/">Home</a>
              </li>
              <li>
                <a href="/path1">p1</a>
              </li>
              <li>
                <a href="/path2">p2</a>
                <ul>
                  <li>
                    <a href="/path2/path2.1">p2.1</a>
                  </li>
                  <li>
                    <a href="/path2/path2.2">p2.2</a>
                    <ul>
                      <li>
                        <a href="/path2/path2.2/path2.2.1">p2.2.1</a>
                      </li>
                      <li>
                        <a href="/path2/path2.2/path2.2.2">p2.2.2</a>
                      </li>
                    </ul>
                  </li>
                  <li>
                    <a href="/i-do-not-math-the-url-path-hierachy">p2n</a>
                  </li>
                </ul>
              </li>
              <li>
                <a href="../../path3">p1</a>
              </li>
              <li>
                <a href="https://patternslib.com/path4">p1</a>
              </li>
            </ul>
          </nav>
        `;

        // Set portal URL directly on document body
        document.body.dataset.portalUrl = "https://patternslib.com";

        const instance = new Pattern(document.querySelector(".pat-navigation"));
        await events.await_pattern_init(instance);

        const it0 = document.querySelector("a[href='/']");
        const it1 = document.querySelector("a[href='/path1']");
        const it2 = document.querySelector("a[href='/path2']");
        const it21 = document.querySelector("a[href='/path2/path2.1']");
        const it22 = document.querySelector("a[href='/path2/path2.2']");
        const it221 = document.querySelector("a[href='/path2/path2.2/path2.2.1']");
        const it222 = document.querySelector("a[href='/path2/path2.2/path2.2.2']");
        const it2n = document.querySelector("a[href='/i-do-not-math-the-url-path-hierachy']"); // prettier-ignore
        const it3 = document.querySelector("a[href='../../path3']");
        const it4 = document.querySelector("a[href='https://patternslib.com/path4']");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it0);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path1");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it1);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path2");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it2);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path2/path2.1");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(2);
        expect(document.querySelector(".current a")).toBe(it21);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path2/path2.2");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(2);
        expect(document.querySelector(".current a")).toBe(it22);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path2/path2.2/path2.2.1");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(4);
        expect(document.querySelector(".current a")).toBe(it221);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path2/path2.2/path2.2.2");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(4);
        expect(document.querySelector(".current a")).toBe(it222);

        instance.clear_items();
        instance.mark_items_url(
            "https://patternslib.com/i-do-not-math-the-url-path-hierachy"
        );

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(2);
        expect(document.querySelector(".current a")).toBe(it2n);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path3");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it3);

        instance.clear_items();
        instance.mark_items_url("https://patternslib.com/path4");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it4);
    });
});

describe("4 - Navigation pattern tests - Mark items based based clicking without pat-inject.", () => {
    beforeEach(() => {
        document.body.innerHTML = "";
    });

    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("navigation roundtrip", async () => {
        document.body.innerHTML = `
          <nav class="pat-navigation"
               data-pat-navigation="in-path-class: inPath">
            <ul>
              <li class="current">
                <a class="current" href="/home">Home</a>
              </li>
              <li>
                <a href="/path1">p1</a>
              </li>
              <li>
                <a href="/path2">p2</a>
                <ul>
                  <li>
                    <a href="/path2/path2.1">p2.1</a>
                  </li>
                  <li>
                    <a href="/path2/path2.2">p2.2</a>
                    <ul>
                      <li>
                        <a href="/path2/path2.2/path2.2.1">p2.2.1</a>
                      </li>
                      <li>
                        <a href="/path2/path2.2/path2.2.2">p2.2.2</a>
                      </li>
                    </ul>
                  </li>
                </ul>
              </li>
            </ul>
          </nav>
        `;

        const instance = new Pattern(document.querySelector(".pat-navigation"));
        await events.await_pattern_init(instance);

        const it0 = document.querySelector("a[href='/home']");
        const it1 = document.querySelector("a[href='/path1']");
        const it2 = document.querySelector("a[href='/path2']");
        const it21 = document.querySelector("a[href='/path2/path2.1']");
        const it22 = document.querySelector("a[href='/path2/path2.2']");
        const it221 = document.querySelector("a[href='/path2/path2.2/path2.2.1']");
        const it222 = document.querySelector("a[href='/path2/path2.2/path2.2.2']");

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it0);

        instance.clear_items();
        it1.click();

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it1);

        instance.clear_items();
        it2.click();

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(0);
        expect(document.querySelector(".current a")).toBe(it2);

        instance.clear_items();
        it21.click();

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(2);
        expect(document.querySelector(".current a")).toBe(it21);

        instance.clear_items();
        it22.click();

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(2);
        expect(document.querySelector(".current a")).toBe(it22);

        instance.clear_items();
        it221.click();

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(4);
        expect(document.querySelector(".current a")).toBe(it221);

        instance.clear_items();
        it222.click();

        expect(document.querySelectorAll(".current").length).toBe(2);
        expect(document.querySelectorAll(".inPath").length).toBe(4);
        expect(document.querySelector(".current a")).toBe(it222);
    });
});

describe("5 - Navigation pattern tests - Destroy.", () => {
    const listener_ids = (el, name) =>
        [...(event_listener_map.get(el)?.keys() || [])].filter((id) =>
            id.includes(name)
        );

    afterEach(() => {
        document.body.innerHTML = "";
    });

    it("5.1 - Removing the navigation removes its listeners.", async () => {
        document.body.innerHTML = `
          <nav class="pat-navigation">
            <ul>
              <li><a href="#s1" class="scroll-trigger">s1</a></li>
              <li><a href="#s2" class="scroll-trigger">s2</a></li>
            </ul>
          </nav>
          <section id="s1"></section>
          <section id="s2"></section>
        `;

        const nav = document.querySelector(".pat-navigation");
        const instance = new Pattern(nav);
        await events.await_pattern_init(instance);
        await events.await_pattern_init(instance.scroll_marker);

        expect(listener_ids(nav, "navigation--").length).toBe(1);

        // Clicking a scroll trigger temporarily disables the scroll marker
        // and listens for scroll events on the scroll container.
        document.querySelector("a[href='#s1']").click();
        expect(instance.scroll_marker.set_current_disabled).toBe(true);
        expect(listener_ids(document, "scroll-marker-enable").length).toBe(1);

        nav.remove();
        await utils.timeout(1);

        expect(instance.destroyed).toBe(true);
        expect(instance.scroll_marker.destroyed).toBe(true);
        expect(listener_ids(nav, "navigation--").length).toBe(0);
        expect(listener_ids(document, "scroll-marker-enable").length).toBe(0);
    });

    it("5.2 - The scroll marker is re-enabled after scrolling.", async () => {
        document.body.innerHTML = `
          <nav class="pat-navigation">
            <ul>
              <li><a href="#s1" class="scroll-trigger">s1</a></li>
            </ul>
          </nav>
          <section id="s1"></section>
        `;

        const nav = document.querySelector(".pat-navigation");
        const instance = new Pattern(nav);
        await events.await_pattern_init(instance);
        await events.await_pattern_init(instance.scroll_marker);

        document.querySelector("a[href='#s1']").click();
        expect(instance.scroll_marker.set_current_disabled).toBe(true);

        document.dispatchEvent(new Event("scroll"));
        await utils.timeout(210); // Wait for the debounced enabler.

        expect(instance.scroll_marker.set_current_disabled).toBe(false);
        expect(listener_ids(document, "scroll-marker-enable").length).toBe(0);
    });
});
