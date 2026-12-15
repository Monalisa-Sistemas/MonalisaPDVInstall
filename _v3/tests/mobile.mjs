import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

// Run on the Vite development server. Inspect the same mesh and camera that
// render the scene, since DOM bounds alone do not expose a WebGL overlap.
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = process.env.URL || "http://127.0.0.1:3220/";
const failures = [];
try {
  for (const self of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    try {
      await page.route("**/src/stage.js*", async (route) => {
        const response = await route.fetch();
        const code = await response.text();
        const hook = "renderer.render(scene, camera);";
        assert.ok(code.includes(hook), "Ponto de inspeção WebGL ausente");
        await route.fulfill({
          response,
          body: code.replace(
            hook,
            hook + "\nwindow.mobileRig = { product, camera, T };",
          ),
        });
      });
      const url = new URL(base);
      url.searchParams.set("review", "1");
      if (self) url.searchParams.set("self", "1");
      await page.goto(url.href);
      await page.waitForFunction(() => window.review && window.mobileRig);
      await page.evaluate(() => document.fonts.ready);

      for (const [width, height, inset] of [
        [393, 852, 0],
        [393, 700, 59],
        [320, 568, 0],
      ]) {
        await page.setViewportSize({ width, height });
        const safeArea = inset
          ? await page.addStyleTag({
              content:
                "body { --top: 59px !important; --bottom: 34px !important; }",
            })
          : null;
        // Let the native resize event update the camera and drawing buffer.
        await page.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        const result = await page.evaluate(
          ({ self }) => {
            const { product, camera, T } = window.mobileRig;
            const canvas = document.querySelector("#scene");
            const section = document.querySelector("section");
            const tabs = document.querySelector("#modes");
            const origin = canvas.getBoundingClientRect();
            const point = new T.Vector3();
            const samples = [1.85, 1.9, 1.95, 2, 2.18];
            if (!self) samples.push(2.2, 2.28);
            const frames = samples.map((position) => {
              review.jump(position);
              let top = Infinity,
                bottom = -Infinity;
              product.traverseVisible((mesh) => {
                if (!["StudioMetal", "StudioLabel"].includes(mesh.name)) return;
                for (
                  let i = 0;
                  i < mesh.geometry.attributes.position.count;
                  i++
                ) {
                  mesh
                    .getVertexPosition(i, point)
                    .applyMatrix4(mesh.matrixWorld)
                    .project(camera);
                  const y = origin.top + ((1 - point.y) * origin.height) / 2;
                  top = Math.min(top, y);
                  bottom = Math.max(bottom, y);
                }
              });
              return {
                position,
                top,
                bottom,
                tabs: tabs.getBoundingClientRect().bottom,
                copy: section.getBoundingClientRect().top,
              };
            });
            review.jump(2);
            const title = parseFloat(
              getComputedStyle(section.querySelector("h1")).fontSize,
            );
            review.jump(self ? 9 : 6);
            return { frames, title, dpr: canvas.width / canvas.clientWidth };
          },
          { self },
        );
        const label = (self ? "self" : "pdv") + " " + width + "×" + height;
        for (const frame of result.frames) {
          const { position, top, bottom, tabs, copy } = frame;
          if (!Number.isFinite(top) || top < tabs + 4 || bottom > copy - 4)
            failures.push(
              label + " lata em " + position + " " + JSON.stringify(frame),
            );
        }
        if (result.title < 24 || result.title > 36)
          failures.push(label + " título " + result.title + " px");
        if (Math.abs(result.dpr - 3) > 0.02)
          failures.push(label + " resolução em repouso " + result.dpr);
        console.log(
          label,
          "folgas mínimas",
          Math.round(Math.min(...result.frames.map((f) => f.top - f.tabs))),
          Math.round(Math.min(...result.frames.map((f) => f.copy - f.bottom))),
          "título",
          result.title.toFixed(1),
          "DPR",
          result.dpr.toFixed(2),
        );
        await safeArea?.evaluate((style) => style.remove());
      }

      const motion = await page.evaluate(
        ({ self }) =>
          new Promise((resolve) => {
            const canvas = document.querySelector("#scene");
            const checkout = self ? 9 : 6;
            const end = self ? 14 : 10;
            review.jump(2);
            window.scrollTo(
              0,
              Math.round(
                ((document.documentElement.scrollHeight - innerHeight) *
                  checkout) /
                  end,
              ),
            );
            const start = performance.now();
            let movingDpr = 3;
            requestAnimationFrame(function sample(now) {
              const { p } = review.stats();
              const dpr = canvas.width / canvas.clientWidth;
              if (p > 2.1 && p < checkout - 0.1)
                movingDpr = Math.min(movingDpr, dpr);
              if ((p > checkout - 0.002 && dpr >= 2.9) || now - start > 23000)
                resolve({ p, movingDpr, stillDpr: dpr });
              else requestAnimationFrame(sample);
            });
          }),
        { self },
      );
      if (motion.movingDpr > 1.8 || motion.stillDpr < 2.9)
        failures.push(
          (self ? "self" : "pdv") +
            " alternância de resolução " +
            JSON.stringify(motion),
        );
      console.log(self ? "self" : "pdv", motion);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
assert.deepEqual(failures, []);
