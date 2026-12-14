import { test, expect } from "@playwright/test";
import { advance } from "../pace.js";

for (const mode of [0, 1]) {
  test(
    "fast scroll covers every chapter at a bounded speed, mode " + mode,
    () => {
      for (const fps of [15, 30, 60, 120]) {
        let p = 0;
        const stops = new Set([0]);
        let frames = 0;
        while (p !== 15 && frames < fps * 16) {
          const next = advance(p, 15, 1 / fps, mode);
          if (next <= p || next - p > 0.17)
            throw new Error("Unexpected movement " + p + " -> " + next);
          p = next;
          stops.add(Math.round(p));
          frames++;
        }
        expect(stops.size).toBe(16);
        expect(p).toBe(15);
        expect(frames / fps).toBeLessThan(14);
        expect(advance(14, 0, 4, mode)).toBeGreaterThan(13.7);
      }
    },
  );
}

test("a fling keeps the office moving and finishes both tours", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/loja.html");
  await expect(page.locator("#checkout")).toHaveAttribute(
    "data-engine",
    /three/,
    { timeout: 25000 },
  );
  for (const mode of [0, 1]) {
    await page.locator(".switch button").nth(mode).click();
    const steps = page.locator("nav button");
    await expect(steps.first()).toHaveAttribute("aria-current", "step");
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("nav button")];
      window.visited = [0];
      const observer = new MutationObserver(() => {
        const i = buttons.findIndex(
          (b) => b.getAttribute("aria-current") === "step",
        );
        if (i >= 0 && window.visited.at(-1) !== i) window.visited.push(i);
        if (i === 15) observer.disconnect();
      });
      observer.observe(document.querySelector("nav"), {
        subtree: true,
        attributeFilter: ["aria-current"],
      });
      scrollTo(0, document.body.scrollHeight);
    });
    await expect(steps.last()).toHaveAttribute("aria-current", "step", {
      timeout: 35000,
    });
    expect(await page.evaluate(() => window.visited)).toEqual(
      Array.from({ length: 16 }, (_, i) => i),
    );
  }
});

test("reversing the wheel cancels a long pending scroll", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/loja.html");
  await expect(page.locator("#checkout")).toHaveAttribute(
    "data-engine",
    /three/,
    { timeout: 25000 },
  );
  await page.mouse.wheel(0, 30000);
  await page.waitForFunction(
    () =>
      document
        .querySelectorAll("nav button")[2]
        .getAttribute("aria-current") === "step",
  );
  await page.mouse.wheel(0, -590);
  await expect
    .poll(() => page.evaluate(() => scrollY / innerHeight))
    .toBeLessThan(2);
  await expect(page.locator("nav button").nth(1)).toHaveAttribute(
    "aria-current",
    "step",
  );
});
