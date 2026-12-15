import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, extname, sep, join } from "node:path";
import { fileURLToPath } from "node:url";

export const dir = resolve(process.env.CAPTURAS ?? "recordings");
export const config = {
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
};
export async function inspect(page, origin) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (
      request.url().startsWith("http") &&
      new URL(request.url()).origin !== origin
    )
      errors.push("Pedido externo " + request.url());
  });
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + " " + response.url());
  });
  // Record draw calls grouped by animation frame, excluding idle frames.
  await page.addInitScript(() => {
    const frames = [];
    let calls = 0,
      triangles = 0,
      last = 0;
    const api = WebGL2RenderingContext.prototype;
    for (const key of [
      "drawElements",
      "drawArrays",
      "drawElementsInstanced",
      "drawArraysInstanced",
    ]) {
      const draw = api[key];
      api[key] = function (...args) {
        calls++;
        if (args[0] === this.TRIANGLES) {
          const n = args[key.includes("Elements") ? 1 : 2];
          triangles += (n * (key.endsWith("Instanced") ? args.at(-1) : 1)) / 3;
        }
        return draw.apply(this, args);
      };
    }
    requestAnimationFrame(function sample(t) {
      if (calls) frames.push({ calls, triangles, ms: t - last });
      last = t;
      calls = triangles = 0;
      requestAnimationFrame(sample);
    });
    window.samples = frames;
  });
  return errors;
}
export const totals = () => ({
  fcp: Math.round(
    performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
  ),
  bytes: performance
    .getEntriesByType("resource")
    .concat(performance.getEntriesByType("navigation"))
    .reduce((n, r) => n + r.transferSize, 0),
  renderer: (() => {
    const gl = document.querySelector("canvas")?.getContext("webgl2");
    const extension = gl?.getExtension("WEBGL_debug_renderer_info");
    return extension
      ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
      : null;
  })(),
});
export function percentile(values, fraction = 0.5) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)] ?? null;
}
async function main() {
  const root = resolve("..");
  // The original bundle remains in demo. Read its matching entry from Git.
  const v2Entry = execFileSync("git", ["show", "1311f09:index.html"], {
    cwd: root,
  });
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost/");
      const path = resolve(
        root,
        "." +
          (url.pathname === "/"
            ? "/index.html"
            : decodeURIComponent(url.pathname)),
      );
      if (
        path !== resolve(root, "index.html") &&
        !path.startsWith(resolve(root, "demo") + sep)
      )
        throw Error();
      const data =
        path === resolve(root, "index.html") ? v2Entry : await readFile(path);
      res.setHeader(
        "Content-Type",
        {
          ".html": "text/html",
          ".js": "text/javascript",
          ".png": "image/png",
          ".css": "text/css",
          ".glb": "model/gltf-binary",
          ".ttf": "font/ttf",
          ".webp": "image/webp",
        }[extname(path)] ?? "application/octet-stream",
      );
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await mkdir(dir, { recursive: true });
  const browser = await chromium.launch(config);
  try {
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    const origin = "http://127.0.0.1:" + server.address().port;
    const all = [];
    for (const [width, height] of [
      [1366, 768],
      [390, 844],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
        isMobile: width < 600,
        hasTouch: width < 600,
      });
      const errors = await inspect(page, origin);
      await page.goto(origin);
      await page.waitForFunction(
        () =>
          document.querySelector("#opening").hidden &&
          window.samples.length > 0,
      );
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(1300);
      const entry = await page.evaluate(totals);
      const shots = [];
      for (const [idx, shot] of [
        "fachada",
        "loja",
        "caixa",
        "leitura",
        "software",
      ].entries()) {
        if (idx) {
          await page.evaluate(() => (window.samples.length = 0));
          await page.locator("nav button").nth(idx).click();
          await page.waitForFunction(
            (i) =>
              document
                .querySelector("output")
                .textContent.trim()
                .startsWith(String(i + 1).padStart(2, "0")),
            idx,
          );
          await page.waitForTimeout(950);
        }
        await page.evaluate(() => {
          window.dispatchEvent(new Event("resize"));
        });
        await page.waitForTimeout(100);
        await page.screenshot({
          path: join(dir, "v2-" + width + "-" + shot + ".png"),
        });
        const frames = await page.evaluate(() => window.samples);
        shots.push({
          shot,
          frames: frames.length,
          calls: frames.at(-1)?.calls,
          triangles: frames.at(-1)?.triangles,
          medianMs: idx ? percentile(frames.slice(1).map((f) => f.ms)) : null,
        });
      }
      all.push({ width, height, entry, shots, errors });
      await page.close();
    }
    console.log(JSON.stringify(all));
    await writeFile(join(dir, "v2.json"), JSON.stringify(all, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
