import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const self of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
    });
    await page.goto(
      (process.env.URL || "http://localhost:3210/") +
        "?review" +
        (self ? "&self" : ""),
    );
    await page.waitForFunction(() => window.review && review.stats().calls > 0);
    await page.mouse.move(500, 400);
    for (const direction of [1, -1]) {
      const dest = direction === 1 ? (self ? 14 : 10) : 0;
      await page.evaluate(
        ({ direction, dest }) => {
          const start = performance.now(),
            seen = new Set();
          let prev = review.stats().p,
            peak = 0,
            backwards = false;
          window.finished = null;
          function frame() {
            const p = review.stats().p,
              ms = performance.now() - start;
            seen.add(document.querySelector("#counter").innerText);
            if ((p - prev) * direction < -0.001) backwards = true;
            peak = Math.max(peak, Math.abs(p - prev));
            prev = p;
            if (Math.abs(p - dest) < 0.001 || ms > 15000)
              window.finished = {
                ms: Math.round(ms),
                count: seen.size,
                peak,
                p,
                backwards,
              };
            else requestAnimationFrame(frame);
          }
          frame();
        },
        { direction, dest },
      );
      for (let j = 0; j < 16; j++) await page.mouse.wheel(0, 3000 * direction);
      await page.waitForFunction(() => window.finished);
      const r = await page.evaluate(() => window.finished);
      console.log(self ? "self" : "pdv", direction, JSON.stringify(r));
      assert.ok(
        !r.backwards &&
          r.ms < 14000 &&
          r.ms > 11000 &&
          r.count === 16 &&
          r.peak < 0.082 &&
          Math.abs(r.p - dest) < 0.001,
      );
    }
    await page.mouse.wheel(0, 8000);
    await page.waitForFunction(() => review.stats().p > 0.83);
    const p = await page.evaluate(() => review.stats().p);
    await page.mouse.wheel(0, -300);
    await page.waitForTimeout(350);
    assert.ok((await page.evaluate(() => review.stats().p)) < p);
    await page.close();
  }
} finally {
  await browser.close();
}
