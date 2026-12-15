import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import { config, inspect, totals, dir, percentile } from "./baseline.mjs";

const url = new URL(process.env.URL || "http://127.0.0.1:3220/");
url.searchParams.set("review", "1");
const views = [
  [1366, 768],
  [390, 844],
  [320, 568],
  [360, 740],
  [430, 932],
  [768, 1024],
  [1920, 1080],
  [2560, 1440],
  [844, 390],
];
const routes = [
  {
    id: "pdv",
    last: 10,
    sale: 5,
    names: ["fachada", "loja", "lata", "caixa", "leitura", "software"],
  },
  {
    id: "self",
    last: 14,
    sale: 9,
    names: [
      "fachada",
      "loja",
      "lata",
      "totem",
      "inicio",
      "feijao",
      "compras",
      "produtos",
      "monstruoso",
      "software",
    ],
  },
];
const stages = ["pagamento", "cartao", "processando", "cupom", "final"];
function destination(route) {
  const target = new URL(url);
  if (route.id === "self") target.searchParams.set("self", "1");
  else target.searchParams.delete("self");
  return target;
}
const records = [],
  failures = [];
await mkdir(dir, { recursive: true });
const browser = await chromium.launch(config);
async function ready(page) {
  await page.waitForFunction(
    () => document.body?.dataset.ready === "true" && window.review,
    {},
    { timeout: 20000 },
  );
  await page.evaluate(() => document.fonts.ready);
}
async function measure(page, p) {
  const stats = await page.evaluate((pos) => {
    window.review.jump(pos);
    return window.review.stats();
  }, p);
  assert.ok(Math.abs(stats.p - p) < 0.01, "Cena " + p + " ficou em " + stats.p);
  assert.ok(stats.calls > 0 && stats.triangles > 0, "Cena sem geometria");
  return stats;
}
async function inspectLayout(page, p) {
  const issues = await page.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth + 1)
      issues.push("Overflow horizontal");
    for (const sel of ["#download", "#scene", "h1", "#next"]) {
      const el = document.querySelector(sel);
      if (!el) {
        issues.push("Ausente " + sel);
        continue;
      }
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) {
        if (sel === "#download") issues.push("Download oculto");
        continue;
      }
      if (
        ["#download", "#next"].includes(sel) &&
        (r.left < -0.5 ||
          r.right > innerWidth + 0.5 ||
          r.bottom > innerHeight + 0.5 ||
          r.top < -0.5)
      )
        issues.push(sel + " fora da janela");
      if (
        sel === "#download" &&
        !el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        )
      )
        issues.push("Download encoberto");
      if (
        sel === "h1" &&
        el.checkVisibility({ opacityProperty: true }) &&
        (r.left < -1 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1 ||
          r.top < -1)
      )
        issues.push("Título cortado");
    }
    const action = document.querySelector("#action");
    if (action?.checkVisibility({ opacityProperty: true })) {
      const box = action.getBoundingClientRect();
      const footer = document.querySelector("footer").getBoundingClientRect();
      if (box.bottom > footer.top + 1) issues.push("Ação sobre o rodapé");
    }
    const routes = document.querySelectorAll("#modes a[data-route]");
    if (routes.length !== 2) issues.push("Seletor de percursos incompleto");
    for (const el of routes) {
      const r = el.getBoundingClientRect();
      if (
        !r.width ||
        r.right > innerWidth + 1 ||
        r.left < -1 ||
        !el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        )
      ) {
        issues.push("Percurso inacessível " + el.dataset.route);
      }
    }
    return issues;
  });
  if (issues.length)
    failures.push(
      page.viewportSize().width + " p=" + p + " " + issues.join(", "),
    );
}
async function journey(page, last, back = false) {
  return page.evaluate(
    ({ reverse, last }) =>
      new Promise((resolve) => {
        const start = performance.now(),
          path = [];
        window.samples.length = 0;
        window.scrollTo({
          top: reverse ? 0 : document.documentElement.scrollHeight,
          behavior: "instant",
        });
        requestAnimationFrame(function tick() {
          const elapsed = performance.now() - start,
            p = window.review.stats().p;
          path.push(p);
          if (Math.abs(p - (reverse ? 0 : last)) < 0.01 || elapsed > 34000)
            resolve({
              ms: Math.round(elapsed),
              chapters: [...new Set(path.map(Math.round))],
              frames: window.samples.slice(1),
              end: p,
              monotone: path.every(
                (x, i) =>
                  i === 0 || (reverse ? -1 : 1) * (x - path[i - 1]) >= -0.001,
              ),
            });
          else requestAnimationFrame(tick);
        });
      }),
    { reverse: back, last },
  );
}
async function navigation(page, mobile, route) {
  const activate = async (selector) => {
    if (mobile) await page.locator(selector).tap();
    else {
      await page.locator(selector).focus();
      await page.keyboard.press("Enter");
    }
  };
  await activate("#download");
  await page.locator("#installer[open]").waitFor();
  assert.ok(
    (await page.locator("#installer").innerText()).includes("internet"),
  );
  const install = page.locator("#installer a");
  assert.equal(
    await install.nth(0).getAttribute("href"),
    "https://github.com/Monalisa-Sistemas/MonalisaReleases/releases/latest/download/monalisapdv_install.exe",
  );
  const guideURL = new URL(
    await install.nth(1).getAttribute("href"),
    page.url(),
  );
  assert.equal(guideURL.origin, url.origin);
  const guide = await page.request.get(guideURL.href);
  assert.ok(guide.ok() && (await guide.text()).includes('id="como-instalar"'));
  await page.keyboard.press("Escape");
  await activate("#chapters");
  await page.locator("#menu[open]").waitFor();
  assert.equal(await page.locator("#menu nav button").count(), 16);
  assert.equal(await page.locator("#progress button").count(), 16);
  assert.equal(
    await page.locator("#menu nav button[aria-current=true]").count(),
    1,
  );
  assert.match(await page.locator("#counter").textContent(), /^\d\d \/ 16$/);
  const menuLabels = await page.locator("#menu nav button").allTextContents();
  const markerLabels = await page
    .locator("#progress button")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label")),
    );
  assert.deepEqual(markerLabels, menuLabels);
  assert.equal(
    await page.locator("#progress button[aria-current=true]").count(),
    1,
  );
  await page.keyboard.press("Escape");
  assert.deepEqual(
    await page.evaluate(() => document.querySelectorAll("dialog[open]").length),
    0,
  );
}
async function reverseFling(page) {
  await page.mouse.move(550, 390);
  await page.mouse.wheel(0, 8000);
  await page.waitForFunction(() => window.review.stats().p > 0.83);
  const start = await page.evaluate(() => window.review.stats().p);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(350);
  const end = await page.evaluate(() => window.review.stats().p);
  if (end >= start)
    failures.push(
      "Inversão durante rolagem rápida avançou de " + start + " para " + end,
    );
  await page.keyboard.press("Home");
  await page.waitForFunction(() => window.review.stats().p < 0.005, null, {
    timeout: 14000,
  });
}
async function verifySale(page, route) {
  await measure(page, route.sale);
  if (route.id === "self") {
    assert.equal(await page.locator("body").getAttribute("data-step"), "9");
    assert.match(await page.locator("section").innerText(), /97,17/);
    await measure(page, 0);
    return;
  }
  const img = await page
    .locator("#expand img")
    .evaluate((img) => [
      img.naturalWidth,
      img.naturalHeight,
      img.getAttribute("src"),
    ]);
  assert.ok(img[0] > 0 && img[1] > 0, "Captura Flutter indisponível");
  {
    const coverage = await page.evaluate(() => {
      const row = document
        .querySelector("#expand span")
        .getBoundingClientRect();
      const box = document.querySelector("#expand img").getBoundingClientRect();
      return [
        (row.left - box.left) / box.width,
        (row.right - box.left) / box.width,
      ];
    });
    assert.ok(
      coverage[0] < 0.014 && coverage[1] > 0.683,
      "Destaque parcial da linha do produto",
    );
  }
  assert.match(await page.locator("#summary").innerText(), /55,94/);
  await page.locator("#expand").click();
  const detail = page.locator("#detail[open] img");
  await detail.waitFor();
  assert.equal(await detail.getAttribute("src"), img[2]);
  await page.keyboard.press("Escape");

  await measure(page, 3.91);
  assert.equal(await page.locator("body").getAttribute("data-step"), "3");
  await measure(page, 3.95);
  assert.equal(await page.locator("body").getAttribute("data-step"), "4");
  const description = await page.locator("#desc").textContent();
  assert.match(description, /Monstruoso/i);
  assert.match(description, /5,99/);
  await measure(page, 3.91);
  assert.equal(await page.locator("body").getAttribute("data-step"), "3");
  await measure(page, 2);
  assert.match(await page.locator("#label").textContent(), /Monstruoso/i);
  await measure(page, 0);
}

async function switchRoute(page, route) {
  const other = route.id === "pdv" ? "self" : "pdv";
  const expected = (loc) => loc.searchParams.has("self") === (other === "self");
  await measure(page, route.last);
  assert.equal(await page.locator("#next").getAttribute("aria-label"), "Rever");
  await page.locator("#next").click();
  await page.waitForFunction(
    (last) => window.review.stats().p < last - 0.05,
    route.last,
  );
  await measure(page, route.last);
  await page.locator("#action").click();
  await page.waitForURL(expected, { timeout: 18000 });
  await page.waitForFunction(
    () => document.body.dataset.ready === "true",
    {},
    { timeout: 18000 },
  );
  assert.equal(await page.locator("body").getAttribute("data-step"), "0");
  assert.equal(await page.locator("#download").isVisible(), true);
  await page.locator("#modes a[data-route='" + route.id + "']").click();
  await page.waitForURL((loc) => !expected(loc), { timeout: 18000 });
  await page.waitForFunction(
    () => document.body.dataset.ready === "true",
    {},
    { timeout: 18000 },
  );
  assert.equal(await page.locator("body").getAttribute("data-step"), "0");
}
async function rotate(page, route) {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(600);
  await measure(page, 0);
  await page.screenshot({ path: join(dir, "v3-" + route.id + "-rotacao.png") });
  const gap = await page.evaluate(
    () =>
      document.querySelector("footer").getBoundingClientRect().top -
      document.getElementById("action").getBoundingClientRect().bottom,
  );
  if (gap < 0)
    failures.push(
      "Rotação sobrepôs controle de navegação em " + Math.round(-gap) + " px",
    );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  await measure(page, 0);
}

async function swipe(page) {
  const client = await page.context().newCDPSession(page);
  try {
    const start = { x: 191, y: 400 };
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    for (let i = 1; i <= 8; i++) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 191, y: start.y - 28 * i }],
      });
      await page.waitForTimeout(20);
    }
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await page.waitForFunction(() => window.review.stats().p > 0.06);
  } finally {
    await client.detach();
  }
}

async function run(width, height, route) {
  const phone = width <= 844,
    primary = [1366, 390].includes(width);
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(5000);
  const errors = await inspect(page, url.origin);
  const rec = { route: route.id, width, height, errors, shots: [] };
  records.push(rec);
  try {
    await page.goto(destination(route).href);
    await ready(page);
    await page.waitForTimeout(350);
    rec.entry = await page.evaluate(totals);
    if (primary) {
      const trip = await journey(page, route.last);
      const { frames, ...data } = trip;
      rec.forward = {
        ...data,
        rendered: frames.length,
        medianMs: percentile(frames.map((f) => f.ms)),
        p95Ms: percentile(
          frames.map((f) => f.ms),
          0.95,
        ),
      };
      const reverse = await journey(page, route.last, true);
      rec.reverse = {
        end: reverse.end,
        chapters: reverse.chapters,
        ms: reverse.ms,
        monotone: reverse.monotone,
      };
      for (const step of [rec.forward, rec.reverse]) {
        if (
          step.chapters.length !== route.last + 1 ||
          Math.abs(step.end - (step === rec.forward ? route.last : 0)) >=
            0.01 ||
          !step.monotone ||
          step.ms < 22000 ||
          step.ms > 33000
        )
          failures.push(
            "Rolagem " + route.id + " " + width + " " + JSON.stringify(step),
          );
      }
      if (width === 1366) await reverseFling(page);
      await navigation(page, phone, route);
      await page.locator("#next").click();
      await page.waitForFunction(() => window.review.stats().p > 0.1);
      await page.keyboard.press("End");
      await page.waitForFunction(
        (last) => window.review.stats().p >= last - 0.02,
        route.last,
        {
          timeout: 34000,
        },
      );
      await page.reload();
      await ready(page);
      await page.waitForTimeout(250);
      assert.ok(
        await page.evaluate(
          () => window.review.stats().p === 0 && scrollY === 0,
        ),
        "F5 não voltou ao início",
      );
    }
    const samples = new Set(
      Array.from({ length: route.last + 1 }, (_, i) => i),
    );
    if (primary) {
      for (const offset of [
        0.5, 0.56, 1.28, 1.33, 1.96, 2.58, 2.62, 2.69, 3.37, 3.65, 4.34,
      ])
        samples.add(+(route.sale + offset).toFixed(2));
      for (const p of route.id === "pdv"
        ? [
            0.35, 0.65, 1.35, 1.46, 1.56, 1.65, 1.77, 1.84, 2.18, 2.22, 2.6,
            3.5, 3.91, 3.95, 4.3, 4.53, 4.6, 4.8,
          ]
        : [
            0.4, 1.4, 2.8, 3.47, 4.49, 4.8, 5.4, 5.7, 6.3, 6.6, 6.9, 7.4, 7.8,
            7.945, 8.18, 8.4, 8.54, 8.8,
          ])
        samples.add(p);
    }
    const names = route.names.concat(stages);
    for (const p of [...samples].sort((a, b) => a - b)) {
      const stats = await measure(page, p);
      rec.shots.push(stats);
      await page.waitForTimeout(primary ? 90 : 35);
      await inspectLayout(page, p);
      if (primary || p === 0 || p === 2 || p === route.sale || p === route.last)
        await page.screenshot({
          path: join(
            dir,
            "v3-" +
              (route.id === "pdv" ? "" : "self-") +
              width +
              "-" +
              (names[p] ?? p) +
              ".png",
          ),
        });
    }
    for (let p = route.last - 1; p >= 0; p--) await measure(page, p);
    if (primary) await verifySale(page, route);
    if (width === 390) {
      await rotate(page, route);
      await swipe(page);
    }
    if (primary) await switchRoute(page, route);
    if (errors.length) failures.push(width + " " + errors.join("; "));
    console.log(
      route.id,
      width,
      rec.entry,
      rec.forward ?? "",
      rec.shots.map((x) => x.calls + "/" + x.triangles).join(" "),
    );
  } finally {
    await page.close();
  }
}
async function fallback(route) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  try {
    const errors = await inspect(page, url.origin);
    const alt = destination(route);
    alt.searchParams.set("fallback", "1");
    await page.goto(alt.href);
    await page.waitForFunction(() => document.body.dataset.ready === "true");
    await page.waitForTimeout(300);
    await page.screenshot({
      path: join(dir, "v3-" + route.id + "-fallback.png"),
    });
    assert.ok(await page.locator("#download").isVisible());
    await page.keyboard.press("End");
    await page.waitForTimeout(500);
    await page.screenshot({
      path: join(dir, "v3-" + route.id + "-fallback-fim.png"),
    });
    assert.ok(
      await page.evaluate(() => scrollY > 0),
      "Rolagem alternativa indisponível",
    );
    assert.ok(
      await page.evaluate(
        (last) =>
          Number(document.body.dataset.step) === last &&
          getComputedStyle(document.querySelector("#poster"))
            .backgroundImage !== "none",
        route.last,
      ),
      "Sem imagem de encerramento",
    );
    // Vite's single-page fallback may return index.html with status 200 for a
    // missing WebP. Decode every actual background in portrait and landscape.
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1366, height: 768 },
    ]) {
      await page.setViewportSize(viewport);
      const failures = await page.evaluate(async (last) => {
        const bad = [];
        for (let i = 0; i <= last; i++) {
          window.review.jump(i);
          const css = getComputedStyle(
            document.getElementById("poster"),
          ).backgroundImage;
          const src = css.match(/^url\("([^"]+)"\)$/)?.[1];
          const image = new Image();
          try {
            if (!src) throw new Error("Ausente");
            image.src = src;
            await image.decode();
          } catch {
            bad.push(src ?? i);
          }
        }
        return bad;
      }, route.last);
      assert.deepEqual(
        failures,
        [],
        "Imagens ausentes ou inválidas: " + failures.join(", "),
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
try {
  for (const route of routes) {
    if (process.env.ROUTE && process.env.ROUTE !== route.id) continue;
    if (!process.env.FALLBACK_ONLY)
      for (const [w, h] of views) {
        if (
          process.env.WIDTHS &&
          !process.env.WIDTHS.split(",").includes(String(w))
        )
          continue;
        try {
          await run(w, h, route);
        } catch (e) {
          console.error(route.id, w, e.message);
          failures.push(route.id + " " + w + " " + e.message);
        }
      }
    if (!process.env.WIDTHS)
      try {
        await fallback(route);
      } catch (e) {
        failures.push("Fallback " + route.id + " " + e.message);
      }
  }
} finally {
  await browser.close();
  await writeFile(
    join(dir, "v3.json"),
    JSON.stringify({ records, failures }, null, 2),
  );
}
if (failures.length) {
  console.error(failures);
  process.exitCode = 1;
}
