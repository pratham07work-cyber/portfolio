import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const routes = [
  "index.html",
  "about/index.html",
  "projects/meme-capsule/index.html",
  "projects/easy-storage-cloud/index.html",
  "projects/convertix/index.html",
  "404.html",
];
// The ribbon is a zero-sized 3D container, so its own visibility says whether it is drawn.
const ribbonShown = (page) =>
  page
    .locator(".helix__group")
    .evaluate((group) => getComputedStyle(group).visibility === "visible");
// Scrolls the home hero to a point of its story, 0 to 1 over the pin.
const story = (page, p) =>
  page.evaluate((p) => {
    const root = document.querySelector("[data-helix]");
    const run = root.offsetHeight - innerHeight;
    scrollTo(0, root.offsetTop + p * run);
  }, p);

test.beforeEach(async ({ page }) => {
  // Network-independent UI checks use system font fallbacks.
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/css", body: "" }),
  );
});

test("all pages render without runtime errors or broken local resources", async ({
  page,
  request,
}) => {
  const errors = [];
  const failures = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (
      response.url().startsWith("http://127.0.0.1:4173") &&
      response.status() >= 400
    )
      failures.push(response.url());
  });
  for (const route of routes) {
    await page.goto(`/${route}`);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator(".menu-button")).toBeVisible();
    const links = await page
      .locator("a[href], link[href], script[src], img[src], source[srcset]")
      .evaluateAll((elements) => [
        ...new Set(
          elements
            .flatMap((element) => {
              if (element.tagName === "SOURCE")
                return element.srcset
                  .split(",")
                  .map(
                    (item) =>
                      new URL(item.trim().split(" ")[0], location.href).href,
                  );
              return [element.src || element.href];
            })
            .filter((url) => url?.startsWith(location.origin))
            .map((url) => url.split("#")[0]),
        ),
      ]);
    for (const url of links)
      expect((await request.head(url)).status(), url).toBe(200);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
  expect(errors).toEqual([]);
  expect(failures).toEqual([]);
});

test("the hero names Pratham, and its landed tiles open the case studies", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Pratham Pandey");
  await expect(page.locator("[data-helix]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await expect(page.locator(".helix__grid")).toHaveJSProperty("inert", true);
  await story(page, 1);
  await expect(page.locator("[data-helix]")).toHaveAttribute("data-landed", "");
  await expect(page.locator(".helix__grid")).toHaveJSProperty("inert", false);
  const tile = page.locator(".helix__tile").first();
  if (info.project.name === "mobile") await tile.tap();
  else await tile.click();
  await expect(page).toHaveURL(/projects\/meme-capsule\/index.html$/);
  await page.goBack();
  await expect(page.locator(".page-curtain")).toHaveCount(0);
  await expect(page.locator(".menu-button")).toBeVisible();
});

test("a slow display face never shows the unpinned hero first", async ({
  page,
}) => {
  // Defines Anton, then holds its file back, as a first visit on a slow line would.
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({
      contentType: "text/css",
      body: "@font-face{font-family:Anton;src:url(https://fonts.gstatic.com/slow/anton.woff2) format('woff2')}",
    }),
  );
  await page.route("https://fonts.gstatic.com/**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.abort();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);
  const early = await page.evaluate(() => ({
    ready: document.querySelector("[data-helix]").hasAttribute("data-ready"),
    shown:
      getComputedStyle(document.querySelector(".helix__stage")).visibility ===
      "visible",
  }));
  expect(early.ready || !early.shown).toBe(true);
  await expect(page.locator("[data-helix]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await expect(page.locator(".helix__stage")).toHaveCSS(
    "visibility",
    "visible",
  );
});

test("scrolling parts the headline and spins the ribbon through the stage", async ({
  page,
}, info) => {
  test.skip(
    info.project.name === "reduced-motion",
    "Reduced motion fades in place instead.",
  );
  await page.goto("/");
  await expect(page.locator("[data-helix]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  const x = () =>
    page
      .locator(".helix__line--1")
      .evaluate((line) => new DOMMatrix(getComputedStyle(line).transform).m41);
  const start = await x();
  expect(await ribbonShown(page)).toBe(false);
  await story(page, 0.25);
  await expect.poll(() => ribbonShown(page)).toBe(true);
  await expect.poll(x).toBeGreaterThan(start + 100);
  expect(
    await page
      .locator(".helix__slice")
      .evaluateAll(
        (slices) =>
          slices.filter((slice) =>
            slice.style.backgroundImage.includes("ribbon/"),
          ).length,
      ),
  ).toBe(12 * 8);
});

test("reduced motion keeps the ribbon still and fades the grid in", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-helix]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await story(page, 0.3);
  await page.waitForTimeout(300);
  expect(await ribbonShown(page)).toBe(false);
  await story(page, 1);
  await expect(page.locator("[data-helix]")).toHaveAttribute("data-landed", "");
  await expect(page.locator(".helix__tile").first()).toHaveCSS("opacity", "1");
  // Switching motion back on mid-story brings the ribbon back.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await story(page, 0.3);
  await expect.poll(() => ribbonShown(page)).toBe(true);
});

test("menu contains focus, locks background, closes with Escape, and restores focus", async ({
  page,
}) => {
  await page.goto("/");
  const menu = page.locator("#site-menu");
  const trigger = page.locator(".menu-button");
  await expect(menu).not.toBeVisible();
  await page.locator(".menu-close").evaluate((element) => element.focus());
  await expect(page.locator(".menu-close")).not.toBeFocused();
  await trigger.click();
  await expect(page.locator(".menu-close")).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Shift+Tab");
  await expect(menu.locator("a").last()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".menu-close")).toBeFocused();
  expect(await menu.evaluate((element) => element.matches(":modal"))).toBe(
    true,
  );
  expect(
    await page
      .locator("body")
      .evaluate((element) => getComputedStyle(element).overflowY),
  ).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("every gallery screen is reachable using native horizontal scrolling", async ({
  page,
}) => {
  await page.goto("/projects/meme-capsule/index.html");
  const gallery = page.locator(".gallery-scroll");
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toHaveCSS("overflow-x", "auto");
  await gallery.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => gallery.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await gallery.evaluate((element) =>
    element.scrollTo({ left: element.scrollWidth, behavior: "instant" }),
  );
  await expect
    .poll(() =>
      page
        .locator(".screen")
        .last()
        .evaluate(
          (element) =>
            element.getBoundingClientRect().right <=
            document.querySelector(".gallery-scroll").getBoundingClientRect()
              .right +
              1,
        ),
    )
    .toBe(true);
  await expect
    .poll(() =>
      page
        .locator(".screen img")
        .last()
        .evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  expect(
    await page
      .locator(".screen img")
      .last()
      .evaluate((image) => image.currentSrc),
  ).toMatch(/\.webp$/);
});

test("architecture nodes retain placement and support keyboard selection and tabs", async ({
  page,
}) => {
  await page.goto("/projects/convertix/index.html");
  const node = page.locator('[data-node="backend"]');
  await node.scrollIntoViewIfNeeded();
  const matrix = () =>
    node.evaluate((element) => {
      const matrix = new DOMMatrix(getComputedStyle(element).transform);
      return [matrix.e, matrix.f];
    });
  expect(await matrix()).toEqual([18, 218]);
  await node.focus();
  await page.keyboard.press("Enter");
  await expect(node).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#detail-backend")).toBeVisible();
  await expect(page.locator("#detail-client")).not.toBeVisible();
  expect(await matrix()).toEqual([18, 218]);
  await node.hover();
  expect(await matrix()).toEqual([18, 218]);
  const topology = page.getByRole("tab", { name: "Topology" });
  await topology.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Pipeline" })).toBeFocused();
  await expect(page.locator("#view-pipeline")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Decisions" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("walkthroughs show separate project branches and never claim live verification", async ({
  page,
}, info) => {
  await page.goto("/projects/convertix/index.html");
  const select = page.locator("#flow-path");
  await select.selectOption({ label: "Local media conversion" });
  await page.locator("#run-sim-btn").click();
  await expect(page.locator("#flow-status")).toContainText(
    "On-Device Media Engine",
  );
  await expect(page.locator("#flow-status")).not.toContainText(
    "Cloud Document Worker",
  );
  await select.selectOption({ label: "Document conversion" });
  await page.locator("#run-sim-btn").click();
  await expect(page.locator("#flow-status")).toContainText(
    "Cloud Document Worker",
  );
  await expect(page.locator("#flow-status")).not.toContainText(
    "On-Device Media Engine",
  );
  await expect(page.locator("#flow-status")).toContainText(
    "No live requests or measurements",
  );
  if (info.project.name === "reduced-motion")
    await expect(page.locator(".arch-node-group.is-lit")).toHaveCount(0);
  else
    await expect(page.locator("#flow-status")).toContainText(
      "Example complete",
      { timeout: 5000 },
    );
});

test("essential content and navigation work with JavaScript disabled", async ({
  browser,
}, info) => {
  const context = await browser.newContext({
    ...info.project.use,
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/css", body: "" }),
  );
  for (const route of routes) {
    await page.goto(`http://127.0.0.1:4173/${route}`);
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.locator(".header-links")).toBeVisible();
    await expect(page.locator(".menu-button")).not.toBeVisible();
    if (route.startsWith("projects/")) {
      await expect(page.locator(".case-feature-list li")).toHaveCount(6);
      await expect(page.locator("#view-pipeline")).toBeVisible();
      await expect(page.locator("#view-highlights")).toBeVisible();
      await expect(page.locator(".arch-hud:visible")).toHaveCount(4);
    }
  }
  await page.goto("http://127.0.0.1:4173/index.html");
  // The hero sits in flow: no pin, every tile showing.
  expect(
    await page.locator("[data-helix]").evaluate((root) => root.offsetHeight),
  ).toBeLessThan(3 * (await page.evaluate(() => innerHeight)));
  await expect(page.locator(".helix__tile:visible")).toHaveCount(3);
  await expect(page.locator(".project-grid__card")).toHaveCount(3);
  await page.locator(".project-grid__card").first().click();
  await expect(page).toHaveURL(/projects\/meme-capsule\/index.html$/);
  await context.close();
});

test("nested 404 pages recover at root and repository bases without JavaScript", async ({
  browser,
}) => {
  for (const prefix of [
    "http://127.0.0.1:4173/",
    "http://127.0.0.1:4174/portfolio/",
  ]) {
    for (const javaScriptEnabled of [false, true]) {
      const context = await browser.newContext({ javaScriptEnabled });
      const page = await context.newPage();
      await page.route("https://fonts.googleapis.com/**", (route) =>
        route.fulfill({ contentType: "text/css", body: "" }),
      );
      const failures = [];
      page.on("response", (response) => {
        if (
          response.url().startsWith(prefix) &&
          response.status() >= 400 &&
          response.request().resourceType() !== "document"
        )
          failures.push(response.url());
      });
      const response = await page.goto(`${prefix}missing/nested/page`);
      expect(response.status()).toBe(404);
      await expect(page.locator("h1")).toHaveText("Wrong page.");
      await expect(page.locator(".button")).toHaveAttribute(
        "href",
        prefix.includes("/portfolio/")
          ? "/portfolio/index.html"
          : "/index.html",
      );
      await page.locator(".button").click();
      await expect(page).toHaveURL(`${prefix}index.html`);
      await page.locator(".project-grid__card").first().click();
      await expect(page).toHaveURL(`${prefix}projects/meme-capsule/index.html`);
      await expect(page.locator("h1")).toHaveText("Meme Capsule");
      expect(failures).toEqual([]);
      await context.close();
    }
  }
});

test("missing animation libraries leave navigation, cards, and content usable", async ({
  page,
}) => {
  await page.route("**/js/*.min.js", (route) => route.abort());
  await page.goto("/");
  await page.locator(".menu-button").click();
  await expect(page.locator("#site-menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".project-grid__card").first().click();
  await expect(page.locator("h1")).toHaveText("Meme Capsule");
  await page.locator('[data-node="storage"]').click();
  await expect(page.locator("#detail-storage")).toBeVisible();
});

test("responsive screenshots are smaller than the original set", async () => {
  const manifest = JSON.parse(
    await readFile(
      new URL("../assets/images/manifest.json", import.meta.url),
      "utf8",
    ),
  );
  const images = Object.entries(manifest).filter(([path]) =>
    path.includes("meme-capsule/"),
  );
  const original = images.reduce(
    (sum, [, image]) => sum + image.originalBytes,
    0,
  );
  const optimized = images.reduce(
    (sum, [, image]) => sum + image.sources.at(-1).bytes,
    0,
  );
  expect(optimized).toBeLessThan(original * 0.3);
});

test("at 320px the landed tiles fit between the bar and the screen's foot", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await expect(page.locator("[data-helix]")).toHaveAttribute(
    "data-ready",
    "true",
  );
  await story(page, 1);
  await expect(page.locator("[data-helix]")).toHaveAttribute("data-landed", "");
  const bar = await page
    .locator(".shell-header")
    .evaluate((header) => header.getBoundingClientRect().bottom);
  const boxes = () =>
    page
      .locator(".helix__tile")
      .evaluateAll((tiles) =>
        tiles.map((tile) => tile.getBoundingClientRect().toJSON()),
      );
  // The landed grid drifts up into its final place over the last of the scroll.
  await expect
    .poll(async () => Math.max(...(await boxes()).map((box) => box.bottom)))
    .toBeLessThanOrEqual(640);
  for (const box of await boxes()) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(320);
    expect(box.top).toBeGreaterThanOrEqual(Math.max(0, bar - 1));
    expect(box.bottom).toBeLessThanOrEqual(640);
  }
});
