import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
  ])
    for (const self of [false, true]) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: width < 700 ? 3 : 1,
        isMobile: width < 700,
        hasTouch: width < 700,
      });
      page.on("pageerror", (e) => console.error(e.message));
      await page.addInitScript(() => {
        const tasks = [],
          frames = [];
        window.capture = { tasks, frames };
        new PerformanceObserver((l) =>
          tasks.push(
            ...l
              .getEntries()
              .map((e) => [Math.round(e.startTime), Math.round(e.duration)]),
          ),
        ).observe({ type: "longtask", buffered: true });
        let last = 0;
        function frame(t) {
          if (document.body?.dataset.ready === "true" && !capture.ready)
            capture.ready = t;
          if (last > 0) frames.push([Math.round(last), Math.round(t - last)]);
          last = t;
          if (t < 4500) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      for (let i = 0; i < 2; i++) {
        const url =
          (process.env.URL || "http://localhost:3210/") + (self ? "?self" : "");
        if (!i) await page.goto(url);
        else await page.reload();
        await page.waitForFunction(
          () => document.body.dataset.ready === "true",
        );
        assert.equal(await page.getAttribute("body", "data-motion"), "true");
        await page.waitForTimeout(950);
        assert.equal(await page.getAttribute("body", "data-motion"), "true");
        assert.equal(await page.getAttribute("body", "data-step"), "0");
        console.log(
          width,
          self,
          i,
          JSON.stringify(
            await page.evaluate(() => {
              const { ready, tasks, frames } = capture;
              return {
                fcp: Math.round(
                  performance.getEntriesByName("first-contentful-paint")[0]
                    ?.startTime,
                ),
                ready: Math.round(ready),
                tasks,
                after: Math.max(
                  ...frames.filter((e) => e[0] >= ready - 1).map((e) => e[1]),
                ),
                bytes: performance
                  .getEntriesByType("resource")
                  .filter((e) => e.startTime <= ready)
                  .reduce((n, e) => n + e.transferSize, 0),
              };
            }),
          ),
        );
      }
      await page.close();
    }
} finally {
  await browser.close();
}
