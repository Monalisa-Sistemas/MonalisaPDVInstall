import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1180, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto((process.env.URL || "http://localhost:3210/") + "?review");
  await page.waitForFunction(() => window.review?.stats().calls > 0);
  for (const p of [0, 0.72, 1, 1.7, 2, 3, 4.1]) {
    await page.evaluate((n) => review.jump(n), p);
    const frame = () =>
      page.screenshot({ clip: { x: 520, y: 120, width: 545, height: 410 } });
    const first = await frame();
    await page.mouse.move(946, 287);
    await page.mouse.down();
    await page.mouse.move(498, 459, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(100);
    assert(!(await frame()).equals(first), "Arraste sem efeito em " + p);
    assert(
      Math.abs((await page.evaluate(() => review.stats().p)) - p) < 0.01,
      "Arraste mudou de capítulo",
    );
  }
  await page.locator("#sound").click();
  assert.equal(
    await page.locator("#sound").getAttribute("aria-pressed"),
    "true",
  );
  await page.waitForTimeout(500);
  await page.locator("#sound").click();
  assert.equal(
    await page.locator("#sound").getAttribute("aria-pressed"),
    "false",
  );
  assert.deepEqual(errors, []);
  console.log("OK · controles de órbita, produto, caixa e som");
} finally {
  await browser.close();
}
