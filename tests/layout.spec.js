import { test, expect } from "@playwright/test";

const routes = [
  "index.html",
  "about/index.html",
  "projects/meme-capsule/index.html",
  "projects/easy-storage-cloud/index.html",
  "projects/convertix/index.html",
  "404.html",
];

// Run this viewport matrix once, in addition to the interaction suite's profiles.
test.beforeEach(async ({ page }) => {
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/css", body: "" }),
  );
  await page.route("**/js/*.min.js", (route) => route.abort());
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`text stays readable and inside its layout at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of routes) {
      await page.goto(`/${route}`);
      const issues = await page.evaluate(() => {
        const issues = [];
        const selectors =
          "h1,h2,h3,h4,.footer__headline,.next-project,.project-grid__name,.project-grid__text,.helix__cap";
        for (const element of document.querySelectorAll(selectors)) {
          // The pinned hero is a 3D scene placed by script; it has its own check below.
          if (
            !element.checkVisibility() ||
            element.closest("[inert]") ||
            element.closest(".helix[data-ready]")
          )
            continue;
          const style = getComputedStyle(element);
          const size = parseFloat(style.fontSize);
          const label = element.textContent
            .trim()
            .replace(/\s+/g, " ")
            .slice(0, 60);
          // Shorter-than-font line boxes and extreme negative tracking caused
          // the original glyph collisions, even when the DOM boxes did not overlap.
          // Anton is set only in capitals, which never reach the descender, so its
          // lines may close up to 0.85 of the size.
          const capitals =
            style.fontFamily.includes("Anton") &&
            style.textTransform === "uppercase";
          if (parseFloat(style.lineHeight) < size * (capitals ? 0.85 : 1))
            issues.push(`${label}: compressed line height`);
          if (parseFloat(style.letterSpacing) < -0.05 * size)
            issues.push(`${label}: colliding letter spacing`);
          const range = document.createRange();
          range.selectNodeContents(element);
          const box = element.getBoundingClientRect();
          if (
            [...range.getClientRects()].some(
              (rect) =>
                rect.width > 1 &&
                (rect.right > box.right + 2 || rect.left < box.left - 2),
            )
          )
            issues.push(`${label}: text overflows its column`);
        }
        const pairs = [
          [".field-hero__title", ".field-hero__tagline"],
          [".field-hero__tagline", ".project-hero__badge"],
          [".project-hero__badge", ".facts"],
        ];
        for (const [firstSelector, secondSelector] of pairs) {
          const first = document.querySelector(firstSelector),
            second = document.querySelector(secondSelector);
          if (!first || !second) continue;
          const range = document.createRange();
          range.selectNodeContents(first);
          // Field-hero titles clip each line to its box (plus 0.08em of margin), so
          // nothing is drawn below that, whatever the font's unused descent.
          const bottom = first.matches(".field-hero__title")
            ? first.getBoundingClientRect().bottom +
              0.08 * parseFloat(getComputedStyle(first).fontSize)
            : range.getBoundingClientRect().bottom;
          range.selectNodeContents(second);
          if (bottom > range.getBoundingClientRect().top + 1)
            issues.push(`${firstSelector} touches ${secondSelector}`);
        }
        // The hero's two lines and the portrait stay on screen, and the
        // portrait never runs into the end of the first line.
        const helix = document.querySelector(".helix[data-ready]");
        if (helix) {
          const line1 = helix.querySelector(".helix__line--1");
          const port = helix.querySelector(".helix__port");
          for (const element of [
            line1,
            port,
            helix.querySelector(".helix__line--2"),
          ]) {
            const box = element.getBoundingClientRect();
            if (box.left < -1 || box.right > innerWidth + 1)
              issues.push(`${element.className} leaves the screen`);
          }
          if (
            port.getBoundingClientRect().left <
            line1.getBoundingClientRect().right - 1
          )
            issues.push("hero portrait runs into the first line");
        }
        return issues;
      });
      expect(issues, `${route} at ${width}px`).toEqual([]);
    }
  });
}
