import { expect, test } from "@playwright/test";

const stages = ["Início", "Leitura", "Carrinho", "Pagamento", "Cupom"];
const screenshots = ["Antes", "Antes", 1, 2, 3];

function chapter(page, name) {
  return page
    .getByRole("group", { name: "Etapas da venda" })
    .getByRole("button", {
      name,
      exact: true,
    });
}

test("os cinco capítulos exibem as telas reais de cada modelo", async ({
  page,
}) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });

  for (const [modelName, filePrefix] of [
    ["PDV tradicional", "pdv"],
    ["Self-checkout", "self"],
  ]) {
    const model = page.getByRole("button", { name: modelName, exact: true });
    await model.click();
    await expect(model).toHaveAttribute("aria-pressed", "true");

    for (const [index, name] of stages.entries()) {
      await chapter(page, name).click();
      await expect(chapter(page, name)).toHaveAttribute("aria-current", "step");
      await expect(page.locator('#steps [aria-current="step"]')).toHaveCount(1);
      await expect(page.locator("#count")).toHaveText(`0${index + 1} / 05`);
      await expect(page.locator("#fallback")).toHaveAttribute(
        "src",
        `./screens/${filePrefix}${screenshots[index]}.png`,
      );
    }
  }

  await page.locator("#action").click();
  await expect(
    page.getByRole("button", { name: "PDV tradicional", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(chapter(page, "Início")).toHaveAttribute("aria-current", "step");
  expect(pageErrors).toEqual([]);
});

test("navega por rolagem, teclado e setas da página", async ({ page }) => {
  await page.goto("/");
  const previous = page.getByRole("button", { name: "Voltar", exact: true });
  const next = page.getByRole("button", { name: "Avançar", exact: true });
  await expect(previous).toBeDisabled();

  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "PDV tradicional", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(chapter(page, "Leitura")).toHaveAttribute(
    "aria-current",
    "step",
  );

  await next.click();
  await expect(chapter(page, "Carrinho")).toHaveAttribute(
    "aria-current",
    "step",
  );
  await page.keyboard.press("ArrowLeft");
  await expect(chapter(page, "Leitura")).toHaveAttribute(
    "aria-current",
    "step",
  );

  const scrollInterval = await page.evaluate(
    () => (document.documentElement.scrollHeight - window.innerHeight) / 4,
  );
  expect(scrollInterval).toBeGreaterThan(0);
  await page.mouse.wheel(0, scrollInterval);
  await expect(chapter(page, "Carrinho")).toHaveAttribute(
    "aria-current",
    "step",
  );

  await chapter(page, "Cupom").click();
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(chapter(page, "Pagamento")).toHaveAttribute(
    "aria-current",
    "step",
  );
});

test("zoom usa a captura da etapa e devolve o foco ao fechar com Escape", async ({
  page,
}) => {
  await page.goto("/");
  await chapter(page, "Pagamento").click();
  await expect(chapter(page, "Pagamento")).toHaveAttribute(
    "aria-current",
    "step",
  );

  const zoom = page.getByRole("button", { name: "Ampliar tela" });
  await zoom.focus();
  await page.keyboard.press("Enter");

  const dialog = page.getByRole("dialog", { name: "Captura do aplicativo" });
  const image = dialog.getByRole("img");
  await expect(dialog).toBeVisible();
  // The live total and the credit target are drawn over the original capture.
  // Compare the untouched header instead of depending on a file or data URL.
  await expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(1366);
  expect(
    await image.evaluate(async (img) => {
      const original = new Image();
      original.src = "./screens/pdv2.png";
      await original.decode();
      const header = (source) => {
        const canvas = document.createElement("canvas");
        canvas.width = 1366;
        canvas.height = 164;
        canvas.getContext("2d").drawImage(source, 0, 0);
        return canvas.toDataURL();
      };
      return (
        img.naturalHeight === original.naturalHeight &&
        header(img) === header(original)
      );
    }),
  ).toBe(true);
  await image.click();
  await expect(image).toHaveClass(/\bfull\b/);
  await dialog.getByRole("button", { name: "Ajustar" }).press("Enter");
  await expect(image).not.toHaveClass(/\bfull\b/);

  await page.keyboard.press("ArrowRight");
  await expect(page.locator('#steps [aria-current="step"]')).toHaveText(
    "Pagamento",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(zoom).toBeFocused();
});

test("sem WebGL as capturas carregam e respondem à navegação", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type.startsWith("webgl") || type === "experimental-webgl")
        return null;
      return getContext.call(this, type, ...args);
    };
  });
  await page.goto("/");
  await expect(page.locator("canvas")).toBeHidden();
  const image = page.getByRole("img", { name: "Tela do terminal" });
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBe(1366);

  await page
    .getByRole("button", { name: "Self-checkout", exact: true })
    .click();
  await chapter(page, "Cupom").click();
  await expect(chapter(page, "Cupom")).toHaveAttribute("aria-current", "step");
  await expect(image).toHaveAttribute("src", "./screens/self3.png");
  await expect
    .poll(() => image.evaluate((element) => element.naturalWidth))
    .toBe(768);

  await page.getByRole("button", { name: "Explorar detalhe" }).click();
  const dialog = page.getByRole("dialog", { name: "Captura do aplicativo" });
  await expect(dialog.getByRole("img")).toHaveAttribute(
    "src",
    new URL("./screens/self3.png", page.url()).href,
  );
  await dialog.getByRole("button", { name: "Fechar" }).click();
  await expect(dialog).not.toBeVisible();
});
