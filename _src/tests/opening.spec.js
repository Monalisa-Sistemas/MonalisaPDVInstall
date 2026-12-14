import { test, expect } from "@playwright/test";

for (const [hash, photo, canvas] of [
  ["", "loja", "#market"],
  ["#self", "self", "#checkout"],
]) {
  test(
    "F5 mostra a abertura de " + photo + " enquanto o 3D carrega",
    async ({ page }) => {
      // Hold the first dynamic import, including on a warm reload.
      let release;
      const pending = new Promise((resolve) => {
        release = resolve;
      });
      await page.route(/\/store(?:-[\w-]+)?\.js(?:\?.*)?$/, async (route) => {
        await pending;
        await route.continue();
      });
      try {
        await page.goto("/loja.html" + hash, { waitUntil: "commit" });
        const steps = page.locator("nav button");
        await expect(steps.first()).toHaveAttribute("aria-current", "step");
        await steps.nth(3).click();
        await expect(steps.nth(3)).toHaveAttribute("aria-current", "step");
        await page.reload({ waitUntil: "commit" });
        const visible = page.locator("#visual img:visible");
        await expect(visible).toHaveAttribute(
          "src",
          "./screens/abertura-" + photo + ".webp",
        );
        await visible.evaluate((img) => img.decode());
        await expect(steps.first()).toHaveAttribute("aria-current", "step");
        await expect(page.locator("#poster")).toBeHidden();
      } finally {
        release();
      }
      await expect(page.locator(canvas)).toHaveAttribute(
        "data-engine",
        /three/,
        { timeout: 30000 },
      );
      await expect(page.locator("#visual img:visible")).toHaveCount(0, {
        timeout: 30000,
      });
    },
  );
}
