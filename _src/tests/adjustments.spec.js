import { expect, test } from "@playwright/test";

const cases = [
  { model: "PDV tradicional", base: 5994, blockWebGL: false },
  { model: "Self-checkout", base: 10708, blockWebGL: true },
];

function cents(text) {
  const prices = text.match(/\d[\d.]*,\d{2}/g) ?? [];
  const lastPrice = prices.at(-1);
  return lastPrice ? Number(lastPrice.replace(/[.,]/g, "")) : NaN;
}

for (const { model, base, blockWebGL } of cases) {
  test(`promoção, desconto e acréscimo podem ser aplicados e revertidos no ${model}`, async ({
    page,
  }) => {
    if (blockWebGL) {
      await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          if (type.startsWith("webgl") || type === "experimental-webgl")
            return null;
          return getContext.call(this, type, ...args);
        };
      });
    }
    await page.goto("/");
    await page.getByRole("button", { name: model, exact: true }).click();
    const steps = page.getByRole("group", { name: "Etapas da venda" });
    await steps.getByRole("button", { name: "Carrinho", exact: true }).click();

    const adjustments = page.locator("#adjust");
    const total = adjustments.locator("output");
    const options = [
      [adjustments.getByRole("button", { name: /promoção/i }), -300],
      [adjustments.getByRole("button", { name: /desconto/i }), -200],
      [adjustments.getByRole("button", { name: /acréscimo/i }), 100],
    ];
    let expectedTotal = base;
    await expect(total).toBeVisible();
    await expect
      .poll(async () => cents(await total.innerText()))
      .toBe(expectedTotal);

    for (const [option, delta] of options) {
      await expect(option).toHaveAttribute("aria-pressed", "false");
      await option.focus();
      await page.keyboard.press("Space");
      await expect(option).toHaveAttribute("aria-pressed", "true");
      expectedTotal += delta;
      await expect
        .poll(async () => cents(await total.innerText()))
        .toBe(expectedTotal);
    }

    for (const [option, delta] of options.toReversed()) {
      await option.click();
      await expect(option).toHaveAttribute("aria-pressed", "false");
      expectedTotal -= delta;
      await expect
        .poll(async () => cents(await total.innerText()))
        .toBe(expectedTotal);
    }
  });
}

test("as sete combinações de ajustes mostram as capturas correspondentes do PDV", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Carrinho", exact: true }).click();

  const adjustments = page.locator("#adjust");
  const promotion = adjustments.getByRole("button", { name: /promoção/i });
  const discount = adjustments.getByRole("button", { name: /desconto/i });
  const surcharge = adjustments.getByRole("button", { name: /acréscimo/i });
  const preview = page.locator("#fallback");
  const combinations = [
    [promotion, 1],
    [discount, 3],
    [promotion, 2],
    [surcharge, 6],
    [promotion, 7],
    [discount, 5],
    [promotion, 4],
  ];

  for (const [option, mask] of combinations) {
    await option.click();
    const path = "./screens/pdv1-" + mask + ".png";
    const url = new URL(path, page.url()).href;
    await expect(preview).toHaveAttribute("src", path);
    await expect
      .poll(() =>
        preview.evaluate(
          (image, expectedUrl) =>
            image.complete &&
            image.currentSrc === expectedUrl &&
            image.naturalWidth > 0,
          url,
        ),
      )
      .toBe(true);
  }
});

test("cupom demonstrativo usa o total calculado com os ajustes da venda", async ({
  page,
}) => {
  await page.goto("/");
  const steps = page.getByRole("group", { name: "Etapas da venda" });
  await steps.getByRole("button", { name: "Carrinho", exact: true }).click();

  const adjustments = page.locator("#adjust");
  await adjustments.getByRole("button", { name: /promoção/i }).click();
  await adjustments.getByRole("button", { name: /desconto/i }).click();
  await adjustments.getByRole("button", { name: /acréscimo/i }).click();
  await expect
    .poll(async () => cents(await adjustments.locator("output").innerText()))
    .toBe(5594);

  await steps.getByRole("button", { name: "Pagamento", exact: true }).click();
  await steps.getByRole("button", { name: "Cupom", exact: true }).click();
  const receipt = page.locator("#receipt");
  await expect(receipt).toBeVisible();
  await receipt.focus();
  await expect(receipt).toBeFocused();
  await page.keyboard.press("Enter");

  const preview = page.locator("#paperPreview");
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute("aria-label", /R\$\s*55,94/);
  await expect
    .poll(() =>
      preview.evaluate((image) => image.complete && image.naturalWidth > 0),
    )
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(preview).not.toBeVisible();
  await expect(receipt).toBeFocused();
});
