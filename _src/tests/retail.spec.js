import { test, expect } from "@playwright/test";
import { sale } from "../receipt.js";

test("a última linha do comprovante é a lata com o preço correto", () => {
  for (const mode of [0, 1])
    for (let mask = 0; mask < 8; mask++) {
      const { items } = sale(mode, mask);
      expect(items.at(-1)).toEqual([
        "MONSTER 473ML",
        1,
        mode ? 1790 : 899,
        mode ? 1790 : 899,
      ]);
    }
});
test("a autorização não pula o processamento e o retorno cancela a espera", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#steps button").nth(3).click();
  const pay = page.locator("#action");
  await expect(pay).toHaveText("Selecionar crédito TEF");
  await pay.click();
  await expect(pay).toHaveText("Aproximar cartão");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 30000 });
  await pay.click();
  const state = page.locator("#paymentStatus");
  await expect(state).toHaveText("Processando pagamento");
  await expect(state).toHaveText("Pagamento aprovado");
  await expect(page.locator("#receipt")).toBeVisible({ timeout: 8000 });
  await page.locator("#steps button").nth(3).click();
  await expect(pay).toBeVisible();
  await pay.click();
  await pay.click();
  await page.locator("#steps button").nth(1).click();
  await expect(state).toBeHidden();
  await expect(page.locator("#fallback")).toHaveAttribute(
    "src",
    "./screens/pdvAntes.png",
  );
});
test("Ampliar e Ajustar ficam no centro do diálogo", async ({ page }) => {
  await page.goto("/");
  await page.locator("nav button").last().click();
  for (const width of [390, 960]) {
    await page.setViewportSize({ width, height: 850 });
    await page.locator("#zoom").click();
    for (let i = 0; i < 2; i++) {
      const box = await page.locator("dialog[open]").boundingBox();
      const btn = await page.locator("#size").boundingBox();
      expect(
        Math.abs(box.x + box.width / 2 - btn.x - btn.width / 2),
      ).toBeLessThan(1);
      await page.locator("#size").click();
    }
    await page.keyboard.press("Escape");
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
