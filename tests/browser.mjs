import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname } from "node:path";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_CHANNEL
    ? { channel: process.env.BROWSER_CHANNEL }
    : {}),
});
await mkdir("test-results", { recursive: true });
try {
  for (const width of [320, 390, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      hasTouch: true,
      isMobile: width < 960,
      deviceScaleFactor: 1,
    });
    await context.route("**/*", async (route) => {
      const u = new URL(route.request().url());
      if (u.hostname === "tempest.hospitalityfuturism.com")
        return route.fulfill({
          body: "<title>Field Guide return</title>",
          contentType: "text/html",
        });
      if (u.hostname !== "pirates.test") return route.abort();
      try {
        await route.fulfill({
          body: await readFile(
            resolve(
              "." +
                (u.pathname.endsWith("/")
                  ? u.pathname + "index.html"
                  : u.pathname),
            ),
          ),
          contentType:
            {
              ".js": "text/javascript",
              ".css": "text/css",
              ".html": "text/html",
            }[extname(u.pathname)] || "text/html",
        });
      } catch {
        await route.abort();
      }
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("https://pirates.test/melee/?from=field-guide");
    const back = page.getByRole("link", { name: "← Field Guide", exact: true });
    await back.waitFor();
    assert.equal(
      await back.getAttribute("href"),
      "https://tempest.hospitalityfuturism.com/field-guide/#reference",
    );
    assert.equal(await back.getAttribute("target"), null);
    const bb = await back.boundingBox(),
      cb = await page.locator("#game").boundingBox();
    assert.ok(
      bb.height >= 44 && bb.y + bb.height <= cb.y,
      "Return target does not cover game",
    );
    assert.ok(
      cb.height > 600 && cb.y + cb.height <= 845,
      "Game fits viewport below return row",
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    await page.waitForTimeout(700);
    await page.screenshot({ path: `test-results/melee-${width}.png` });
    assert.ok(
      await page.locator("#game").evaluate((c) => c.width > 0 && c.height > 0),
      "Game canvas initialized",
    );
    await back.click();
    await page.waitForURL(
      "https://tempest.hospitalityfuturism.com/field-guide/#reference",
    );
    assert.equal(context.pages().length, 1, "Return stays in same tab");
    await page.goBack();
    await back.waitFor();
    for (const query of ["", "?from=someone-else"]) {
      await page.goto("https://pirates.test/melee/" + query);
      assert.equal(
        await page.locator("#field-guide-return").isVisible(),
        false,
      );
      assert.equal(
        Math.round((await page.locator("#game").boundingBox()).height),
        844,
        "Direct visits retain full-height game",
      );
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `Melee ${width}: return link, reserved space, game load, direct entry passed`,
    );
  }
} finally {
  await browser.close();
}
