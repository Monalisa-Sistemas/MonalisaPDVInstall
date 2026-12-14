import { expect, test } from "@playwright/test";

const viewports = [
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  { width: 320, height: 480 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
];

for (const viewport of viewports) {
  test(`controles cabem e respondem em ${viewport.width} × ${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    // As medidas verificam o DOM, que é compartilhado com a apresentação WebGL.
    await page.route("**/*.glb", (route) => route.abort());
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const stages = page
      .getByRole("group", { name: "Etapas da venda" })
      .getByRole("button");

    for (const model of ["PDV tradicional", "Self-checkout"]) {
      await page.getByRole("button", { name: model, exact: true }).click();
      await expect(
        page.getByRole("button", { name: "Ampliar tela" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: model, exact: true }),
      ).toHaveAttribute("aria-pressed", "true");

      for (const name of [
        "Início",
        "Leitura",
        "Carrinho",
        "Pagamento",
        "Cupom",
      ]) {
        const step = stages.filter({ hasText: name });
        await step.click();
        await expect(step).toHaveAttribute("aria-current", "step");
        const problems = await page
          .locator("main button, main h1, main article p, #adjust output")
          .evaluateAll((elements) => {
            const visibleContent = [];
            for (const element of elements) {
              if (!element.checkVisibility()) continue;
              const rect = element.getBoundingClientRect();
              const label =
                element.getAttribute("aria-label") ||
                element.textContent.trim();
              if (
                rect.width <= 0 ||
                rect.height <= 0 ||
                rect.left < -1 ||
                rect.top < -1 ||
                rect.right > innerWidth + 1 ||
                rect.bottom > innerHeight + 1
              ) {
                visibleContent.push(`fora da área visível: ${label}`);
                continue;
              }
              if (element instanceof HTMLButtonElement && !element.disabled) {
                const target = document.elementFromPoint(
                  rect.left + rect.width / 2,
                  rect.top + rect.height / 2,
                );
                if (target !== element && !element.contains(target)) {
                  visibleContent.push(`controle sobreposto: ${label}`);
                }
              }
            }
            if (document.documentElement.scrollWidth > innerWidth) {
              visibleContent.push("a página tem rolagem horizontal");
            }
            return visibleContent;
          });
        expect(problems, `${model} · ${name}`).toEqual([]);
      }
    }
  });
}
