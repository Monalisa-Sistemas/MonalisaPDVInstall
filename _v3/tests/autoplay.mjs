import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.URL || "http://127.0.0.1:3220/";

function destination(self, fallback) {
  const url = new URL(base);
  url.searchParams.set("review", "1");
  if (self) url.searchParams.set("self", "1");
  if (fallback) url.searchParams.set("fallback", "1");
  return url.href;
}

function checkErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return () => assert.deepEqual(errors, []);
}

async function completeStory(self) {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const assertNoErrors = checkErrors(page);
  try {
    await page.clock.install();
    await page.goto(destination(self, true));
    await page.waitForFunction(() => !!window.review);
    await page.clock.pauseAt(
      new Date((await page.evaluate(() => Date.now())) + 1000),
    );
    const toggle = page.locator("#autoplay");
    const counter = page.locator("#counter");
    const route = self ? "self" : "pdv";
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    assert.equal(
      await page.locator("body").getAttribute("data-motion"),
      "false",
    );
    await page.clock.runFor(6000);
    assert.equal(await counter.textContent(), "01 / 16");

    await page.locator("#autoplay").focus();
    await page.keyboard.press("Enter");
    await page.clock.runFor(1500);
    await page.keyboard.press("Enter");
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await page.clock.runFor(6000);
    assert.equal(
      await counter.textContent(),
      "01 / 16",
      "A pausa deixou um avanço agendado",
    );

    await page.evaluate(() => {
      const counter = document.querySelector("#counter");
      window.autoplayChapters = [];
      new MutationObserver(() => {
        window.autoplayChapters.push({
          text: counter.textContent,
          at: performance.now(),
        });
      }).observe(counter, { childList: true });
    });
    await page.keyboard.press("Enter");
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    await page.clock.runFor(2500);
    assert.equal(await counter.textContent(), "01 / 16", "Abertura adiantada");
    for (let i = 0; i < 11; i++) {
      await page.clock.runFor(8000);
      if ((await toggle.getAttribute("aria-pressed")) === "false") break;
    }
    const seen = await page.evaluate(() => window.autoplayChapters);
    assert.deepEqual(
      seen.map(({ text }) => text),
      Array.from(
        { length: 15 },
        (_, i) => String(i + 2).padStart(2, "0") + " / 16",
      ),
    );
    const readingTimes = seen.slice(1).map(({ at }, i) => at - seen[i].at);
    assert.ok(Math.min(...readingTimes) >= 3000, JSON.stringify(readingTimes));
    assert.ok(Math.max(...readingTimes) <= 5100, JSON.stringify(readingTimes));
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await page.clock.runFor(6000);
    assert.equal(await page.locator("body").getAttribute("data-route"), route);
    assert.equal(page.url(), destination(self, true));
    assert.equal(await counter.textContent(), "16 / 16");
    await page.keyboard.press("Enter");
    await page.clock.runFor(100);
    assert.equal(
      await counter.textContent(),
      "01 / 16",
      "Reprodução ao final deve recomeçar a história",
    );
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    assertNoErrors();
    console.log(route, "16 capítulos em ordem", readingTimes.map(Math.round));
  } finally {
    await page.close();
  }
}

async function manualControl() {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  const assertNoErrors = checkErrors(page);
  try {
    await page.goto(destination(false, false));
    await page.waitForFunction(() => window.review && review.stats().calls > 0);
    const toggle = page.locator("#autoplay");
    const position = () => page.evaluate(() => review.stats().p);
    const paused = () => toggle.getAttribute("aria-pressed");
    await toggle.click();
    await page.waitForFunction(() => review.stats().p > 0.03);
    assert.ok(
      (await position()) < 0.6,
      "A câmera chegou ao destino antes da pausa",
    );
    await toggle.click();
    assert.equal(await paused(), "false");
    const held = await position();
    await page.waitForTimeout(650);
    assert.ok(
      Math.abs((await position()) - held) < 0.005,
      "A câmera continuou após a pausa",
    );

    await toggle.click();
    await page.waitForFunction((held) => review.stats().p > held + 0.04, held);
    const beforeUp = await position();
    await page.keyboard.press("ArrowUp");
    assert.equal(await paused(), "false");
    await page.waitForTimeout(600);
    assert.ok(
      (await position()) < beforeUp,
      "↑ deve voltar a partir da cena visível",
    );
    await toggle.click();
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 650);
    await page.waitForFunction(
      () =>
        document.querySelector("#autoplay").getAttribute("aria-pressed") ===
        "false",
    );

    await toggle.click();
    await page.keyboard.press("PageDown");
    assert.equal(await paused(), "false");
    await toggle.click();
    await page.locator("#chapters").click();
    await page.locator("#menu[open]").waitFor();
    assert.equal(await paused(), "false");
    await page.keyboard.press("Escape");
    assert.equal(await paused(), "false");
    assertNoErrors();
    console.log(
      "Pausa em transição, retomada, roda, teclado e menu conferidos",
    );
  } finally {
    await page.close();
  }
}

async function touchControl() {
  const page = await browser.newPage({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const assertNoErrors = checkErrors(page);
  try {
    await page.goto(destination(true, true));
    await page.waitForFunction(() => !!window.review);
    const toggle = page.locator("#autoplay");
    await toggle.tap();
    assert.equal(await toggle.getAttribute("aria-pressed"), "true");
    const client = await page.context().newCDPSession(page);
    try {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: 194, y: 420 }],
      });
      for (let i = 1; i <= 6; i++) {
        await client.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: 194, y: 420 - i * 26 }],
        });
      }
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } finally {
      await client.detach();
    }
    await page.waitForFunction(() => review.stats().p > 0);
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    assertNoErrors();
    console.log(
      "Gesto vertical no celular interrompe e devolve o controle manual",
    );
  } finally {
    await page.close();
  }
}

try {
  await completeStory(false);
  await completeStory(true);
  await manualControl();
  await touchControl();
} finally {
  await browser.close();
}
