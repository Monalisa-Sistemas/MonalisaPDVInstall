import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const self of [true, false])
    for (const [width, height] of [
      [1180, 720],
      [390, 844],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: width === 390,
      });
      await page.goto(
        (process.env.URL || "http://127.0.0.1:3220/") +
          "?review" +
          (self ? "&self" : ""),
      );
      await page.waitForFunction(
        () => window.review && review.stats().calls > 0,
      );
      await page.locator("#chapters").click();
      await page
        .locator("#menu nav button")
        .filter({ hasText: /Empacotamento/i })
        .click();
      const target = self ? 8.72 : 4.65;
      await page.waitForFunction(
        (p) => Math.abs(review.stats().p - p) < 0.015,
        target,
        { timeout: 8500 },
      );
      assert.equal(
        await page.locator("#counter").textContent(),
        self ? "10 / 16" : "09 / 16",
      );
      if (process.env.OUT)
        await page.screenshot({
          path:
            process.env.OUT +
            "/" +
            (self ? "self" : "pdv") +
            "-sacola-pronta-" +
            width +
            ".png",
        });
      await page.close();
    }
  console.log("OK · Paradas de empacotamento no PC e em janela móvel");
} finally {
  await browser.close();
}
