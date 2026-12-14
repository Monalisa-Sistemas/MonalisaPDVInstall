import { test, expect } from "@playwright/test";
const installer =
  "https://github.com/Monalisa-Sistemas/MonalisaReleases/releases/latest/download/monalisapdv_install.exe";
for (const path of ["/loja.html", "/index.html"]) {
  test(
    "Download do Windows visível desde a abertura de " + path,
    async ({ page }) => {
      await page.route("**/*.glb", (route) => route.abort());
      await page.goto(path);
      const link = page.getByRole("link", { name: "Baixar PDV para Windows" });
      for (const [width, height] of [
        [1366, 768],
        [844, 390],
        [390, 844],
        [320, 568],
      ]) {
        await page.setViewportSize({ width, height });
        for (const name of ["PDV tradicional", "Self-checkout"]) {
          await page.getByRole("button", { name, exact: true }).click();
          await expect(link).toBeInViewport({ ratio: 1 });
          await expect(link).toHaveAttribute("href", installer);
          await link.click({ trial: true });
        }
      }
    },
  );
}
test("O guia preserva as instruções e o instalador oficial", async ({
  page,
}) => {
  await page.goto("/loja.html");
  await page.getByRole("link", { name: "Como instalar o PDV" }).click();
  await expect(page.locator("#como-instalar")).toBeInViewport();
  const links = page.locator("a[download]");
  await expect(links).toHaveCount(3);
  for (const link of await links.all())
    await expect(link).toHaveAttribute("href", installer);
});
