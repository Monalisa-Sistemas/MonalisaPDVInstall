import { test, expect } from "@playwright/test";
import { sale } from "../receipt.js";

test("a última linha do comprovante é a lata com o preço correto", () => {
  for (const mode of [0, 1])
    for (let mask = 0; mask < 8; mask++) {
      const { items } = sale(mode, mask);
      expect(items.at(-1)).toEqual([
        "MONSTRUOSO 473ML",
        1,
        mode ? 1790 : 899,
        mode ? 1790 : 899,
      ]);
    }
});
test("passeio completo por rolagem com retorno ao início", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/loja.html");
  await expect(page.locator("#market")).toHaveAttribute(
    "data-engine",
    /three/,
    { timeout: 25000 },
  );
  const steps = page.locator("nav button");
  await expect(steps).toHaveCount(16);
  for (const mode of [0, 1]) {
    await page.locator(".switch button").nth(mode).click();
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0]) {
      await page.evaluate(
        (i) =>
          scrollTo(
            0,
            (i * (document.documentElement.scrollHeight - innerHeight)) / 15,
          ),
        i,
      );
      await expect(steps.nth(i)).toHaveAttribute("aria-current", "step");
      await expect(page.locator("#poster")).toBeHidden({ timeout: 12000 });
      if (i === (mode ? 7 : 6)) {
        const canvas = page.locator("#checkout");
        await expect(canvas).toHaveAttribute("data-pinpad", "idle");
        await expect(canvas).toHaveAttribute(
          "data-amount",
          mode ? "10708" : "5594",
        );
        await page.keyboard.press("ArrowRight");
        await expect(steps.nth(i + 1)).toHaveAttribute("aria-current", "step");
        await expect(canvas).toHaveAttribute(
          "data-pinpad",
          mode ? "present" : "processing",
        );
        await page.keyboard.press("ArrowLeft");
        await expect(steps.nth(i)).toHaveAttribute("aria-current", "step");
        await expect(canvas).toHaveAttribute("data-pinpad", "idle");
      }
    }
  }
  expect(errors).toEqual([]);
});

test("o toque na opção Crédito leva à aproximação no self", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 720 });
  await page.goto("/loja.html#self");
  await expect(page.locator("#checkout")).toHaveAttribute(
    "data-engine",
    /three/,
    { timeout: 25000 },
  );
  const steps = page.locator("nav button");
  await steps.nth(7).click();
  await expect(page.locator("#continue")).toHaveText("Selecionar crédito");
  await expect(page.locator("#poster")).toBeHidden();
  // Center of the Flutter credit tile at this viewport.
  await page.mouse.click(703, 373);
  await expect(steps.nth(8)).toHaveAttribute("aria-current", "step");
  await page.keyboard.press("ArrowLeft");
  await expect(steps.nth(7)).toHaveAttribute("aria-current", "step");
});

test("as leituras intermediárias mantêm o valor e a ordem ao voltar", async () => {
  const { cartCount, totals } = await import("../payment-screen.js");
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 8, 7, 6, 5, 4, 3, 2]) {
    const progress = 3 + (n - 2) / 7;
    expect(cartCount(progress)).toBe(n);
    expect(totals[n]).toBe(
      [4188, 5186, 5925, 6404, 6923, 7360, 8058, 9118][n - 2],
    );
  }
});

test("rolar sem clicar seleciona o crédito e deixa seguir nos dois caixas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/loja.html");
  const canvas = page.locator("#checkout");
  await expect(canvas).toHaveAttribute("data-engine", /three/, {
    timeout: 25000,
  });
  for (const mode of [0, 1]) {
    await page.locator(".switch button").nth(mode).click();
    const choice = mode ? 7 : 6;
    await page.evaluate((i) => scrollTo(0, i * innerHeight), choice);
    await expect(page.locator("nav button").nth(choice)).toHaveAttribute(
      "aria-current",
      "step",
      { timeout: 15000 },
    );
    await expect(canvas).toHaveAttribute("data-pinpad", "idle");
    await page.mouse.wheel(0, await page.evaluate(() => innerHeight));
    await expect(page.locator("nav button").nth(choice + 1)).toHaveAttribute(
      "aria-current",
      "step",
      { timeout: 15000 },
    );
    await expect(canvas).toHaveAttribute(
      "data-pinpad",
      mode ? "present" : "processing",
      { timeout: 12000 },
    );
  }
});
