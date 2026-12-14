import { test, expect } from "@playwright/test";

for (const width of [390, 1366]) {
  test(
    "o atalho antigo preserva o self e os dois finais trocam de história a " +
      width +
      "px",
    async ({ page }) => {
      await page.setViewportSize({ width, height: width < 500 ? 844 : 768 });
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type.startsWith("webgl")
            ? null
            : get.call(this, type, ...args);
        };
      });
      await page.goto("/index.html?origem=favorito#self");
      await expect(page).toHaveURL(/loja\.html\?origem=favorito#self$/);
      const chapters = page.locator("nav button");
      await expect(chapters).toHaveCount(16);
      await expect(page.locator("header a")).toHaveCount(2);
      for (const mode of [1, 0]) {
        await expect(page.locator(".switch button").nth(mode)).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        await page.keyboard.press("ArrowRight");
        await expect(chapters.nth(1)).toHaveAttribute("aria-current", "step");
        await page.locator(".brand").click();
        await expect(chapters.first()).toHaveAttribute("aria-current", "step");
        await page.evaluate(() =>
          scrollTo(0, document.documentElement.scrollHeight),
        );
        await expect(chapters.last()).toHaveAttribute("aria-current", "step");
        await page.locator("#continue").click();
        await expect(chapters.first()).toHaveAttribute("aria-current", "step");
        await expect(
          page.locator(".switch button").nth(1 - mode),
        ).toHaveAttribute("aria-pressed", "true");
      }
      await expect(page).toHaveURL(/loja\.html\?origem=favorito#self$/);
    },
  );
}
