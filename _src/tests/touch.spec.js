import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
});

async function slideLeft(session, canvas) {
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const point = { x: box.x + box.width * 0.73, y: box.y + box.height * 0.7 };
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [point],
  });
  for (let step = 1; step <= 6; step++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ ...point, x: point.x - (box.width * 0.35 * step) / 6 }],
    });
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
}

for (const mode of ["PDV tradicional", "Self-checkout"]) {
  test(`gesto horizontal lê e paga no modelo ${mode}`, async ({
    page,
    context,
  }) => {
    await page.goto("/");
    const canvas = page.locator("canvas");
    await expect(canvas).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: mode, exact: true }).tap();
    const session = await context.newCDPSession(page);
    const steps = page.getByRole("group", { name: "Etapas da venda" });
    for (const [start, end] of [
      ["Leitura", "Carrinho"],
      ["Pagamento", "Cupom"],
    ]) {
      const startingStage = steps.getByRole("button", {
        name: start,
        exact: true,
      });
      await startingStage.tap();
      await expect(startingStage).toHaveAttribute("aria-current", "step");
      if (start === "Pagamento") await page.locator("#action").tap();
      await slideLeft(session, canvas);
      await expect(
        steps.getByRole("button", { name: end, exact: true }),
      ).toHaveAttribute("aria-current", "step", { timeout: 10000 });
    }
    await session.detach();
  });
}
