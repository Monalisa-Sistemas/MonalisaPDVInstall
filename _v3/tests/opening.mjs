import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { join } from "node:path";
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: process.env.SCROLLBAR ? ["--hide-scrollbars"] : [],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const url = process.env.URL || "http://127.0.0.1:3220/";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const [w, h] of [
    [1913, 913],
    [1366, 768],
    [390, 844],
    [768, 1024],
    [1280, 960],
    [980, 1000],
    [320, 568],
    [2560, 1080],
    [900, 990],
  ]) {
    if (process.env.ONE && w !== 1913) continue;
    await page.setViewportSize({ width: w, height: h });
    const route = url + "?review" + (w % 2 === 0 ? "&self" : "");
    let release;
    const hold = new Promise((r) => (release = r));
    await page.route(
      "**/figurantes.glb",
      async (r) => {
        await hold;
        await r.continue();
      },
      { times: 1 },
    );
    await page.goto(route);
    await page.waitForFunction(() => document.body?.dataset.step === "0");
    await page.evaluate(async () => {
      await document.fonts.ready;
      const img = new Image();
      img.src = getComputedStyle(
        document.querySelector("#poster"),
      ).backgroundImage.split('"')[1];
      await img.decode();
    });
    assert.equal(await page.getAttribute("body", "data-ready"), null);
    const shot = (phase) =>
      page.screenshot({
        path:
          process.env.CAPTURAS &&
          join(process.env.CAPTURAS, "opening-" + w + "-" + phase + ".png"),
      });
    const before = await shot("poster");
    release();
    await page.waitForFunction(() => window.review?.stats().calls > 0);
    await page.evaluate(() => review.jump(0));
    const after = await shot("live");
    const score = await page.evaluate(
      async (arr) => {
        const canvas = document.createElement("canvas");
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const [a, b] = await Promise.all(
          arr.map(async (bytes) => {
            const im = new Image();
            im.src = "data:image/png;base64," + bytes;
            await im.decode();
            ctx.drawImage(im, 0, 0);
            return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          }),
        );
        let err = 0,
          n = 0,
          high = 0;
        for (let i = 0; i < a.length; i += 4) {
          const d = Math.abs(a[i + 1] - b[i + 1]);
          err += d;
          n++;
          if (d > 45) high++;
        }
        return { mean: +(err / n).toFixed(2), high: +(high / n).toFixed(4) };
      },
      [before.toString("base64"), after.toString("base64")],
    );
    console.log(
      w,
      h,
      await page.evaluate(
        () => innerWidth - document.getElementById("scene").clientWidth,
      ),
      score,
    );
    if (score.mean > 3 || score.high > 0.005) errors.push(w + "px");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
