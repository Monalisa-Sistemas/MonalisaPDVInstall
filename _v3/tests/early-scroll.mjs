// Force the race between fast navigation and background checkout preparation.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { join } from "node:path";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.URL || "http://localhost:3210/";
try {
  for (const self of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    let release;
    const gate = new Promise((resolve) => (release = resolve));
    await page.route("**/cashier.glb", async (route) => {
      await gate;
      await route.continue();
    });
    let showStore;
    const opening = new Promise((r) => (showStore = r));
    await page.route(
      "**/figurantes.glb",
      async (route) => {
        await opening;
        await route.continue();
      },
      { times: 1 },
    );
    await page.goto(base + (self ? "?self" : ""));
    await page.locator("#action").click();
    await page.waitForFunction(() => document.body.dataset.step === "1");
    assert.equal(await page.getAttribute("body", "data-motion"), "false");
    await page.keyboard.press("Home");
    await page.waitForFunction(() => document.body.dataset.step === "0");
    showStore();
    await page.waitForFunction(() => document.body.dataset.ready === "true");
    assert.equal(await page.getAttribute("body", "data-motion"), "true");
    assert.equal(await page.getAttribute("body", "data-step"), "0");
    await page.keyboard.press("End");
    await page.waitForFunction(
      () => document.querySelector("#counter").textContent === "16 / 16",
    );
    assert.equal(await page.getAttribute("body", "data-motion"), "false");
    await page.keyboard.press("Home");
    await page.waitForFunction(() => document.body.dataset.step === "0");
    await page.keyboard.press("End");
    await page.waitForFunction(
      () => document.querySelector("#counter").textContent === "16 / 16",
    );
    assert.equal(await page.getAttribute("body", "data-motion"), "false");
    release();
    await page.waitForFunction(() => document.body.dataset.motion === "true");
    await page.waitForFunction(
      () => document.querySelector("#counter").textContent === "16 / 16",
    );
    assert.equal(await page.getAttribute("body", "data-motion"), "true");
    await page.reload();
    await page.waitForFunction(() => document.body.dataset.ready === "true");
    await page.waitForTimeout(600);
    assert.equal(await page.getAttribute("body", "data-step"), "0");
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.equal(await page.getAttribute("body", "data-motion"), "true");
    if (process.env.CAPTURAS)
      await page.screenshot({
        path: join(
          process.env.CAPTURAS,
          "v3-f5-" + (self ? "self" : "pdv") + ".jpg",
        ),
        quality: 90,
      });
    assert.deepEqual(errors, []);
    console.log(
      self ? "self" : "pdv",
      "OK, acesso antecipado, inversão, conclusão e F5",
    );
    await page.close();
  }
} finally {
  await browser.close();
}
