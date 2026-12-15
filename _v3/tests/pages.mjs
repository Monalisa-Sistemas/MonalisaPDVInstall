import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const site = "https://monalisa-sistemas.github.io/MonalisaPDVInstall/";
const local = !process.argv.includes("--live");
const root = fileURLToPath(new URL("../../", import.meta.url));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(site))
      failures.push(r.status() + " " + r.url());
  });
  if (local)
    await page.route(site + "**", async (route) => {
      const path = decodeURIComponent(
        route.request().url().slice(site.length).split(/[?#]/)[0],
      );
      const file = resolve(
        root,
        path + (path.endsWith("/") || !path ? "index.html" : ""),
      );
      if (
        file !== join(root, "index.html") &&
        !file.startsWith(join(root, "demo") + sep)
      )
        return route.abort();
      await route.fulfill({ path: file });
    });
  const ready = () =>
    page.waitForFunction(() => window.review?.stats().calls > 0, null, {
      timeout: 45000,
    });
  for (const [path, mode] of [
    ["?review", "pdv"],
    ["demo/loja.html?review#self", "self"],
  ]) {
    await page.goto(site + path);
    await ready();
    assert.equal(await page.getAttribute("body", "data-route"), mode);
    assert.equal(await page.getAttribute("body", "data-step"), "0");
    assert.equal(await page.locator("#download").isVisible(), true);
    assert.equal(
      await page.getAttribute("#download", "href"),
      "https://github.com/Monalisa-Sistemas/MonalisaReleases/releases/latest/download/monalisapdv_install.exe",
    );
    for (const type of ["self", "pdv"])
      assert.equal(
        await page
          .locator('#modes [data-route="' + type + '"]')
          .evaluate((a) => a.href),
        site + (type === "self" ? "?self" : ""),
      );
    for (const [p, content] of mode === "self"
      ? [
          [8, "5,99"],
          [9, "97,17"],
          [11, "97,17"],
          [14, ""],
        ]
      : [
          [4, "5,99"],
          [7, "55,94"],
          [10, ""],
        ]) {
      await page.evaluate((n) => window.review.jump(n), p);
      assert.ok((await page.innerText("section")).includes(content));
    }
    assert.equal(await page.innerText("#counter"), "16 / 16");
    if (process.env.CAPTURAS)
      await page.screenshot({
        path: join(
          process.env.CAPTURAS,
          (local ? "local-" : "public-") + mode + "-final.jpg",
        ),
      });
    console.log(path, mode, "OK");
  }
  await page.goto(site + "demo/index.html?self&fallback");
  await page.waitForFunction(() => document.body?.dataset.route === "self");
  assert.equal(page.url(), site + "?self&fallback");
  await page.goto(site + "#como-instalar");
  await page.waitForURL(site + "demo/instalar.html#como-instalar");
  assert.ok(await page.locator("#como-instalar").count());
  console.log("Links anteriores e guia OK");
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
