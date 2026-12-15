import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const width = +process.argv[2] || 1152,
    height = +process.argv[3] || 672;
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log(m.text().slice(0, 420));
  });
  await page.goto(
    (process.env.URL || "http://127.0.0.1:3220/") +
      (process.env.SELF ? "?self&review" : "?review"),
  );
  await page.waitForFunction(() => window.review, null, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  for (let n of process.argv.slice(4)) {
    console.log(
      n,
      await page.evaluate((k) => {
        review.jump(+k);
        return review.stats();
      }, n),
    );
    await page.screenshot({
      path:
        process.env.OUT +
        "/v3-" +
        (process.env.SELF ? "s" : "") +
        width +
        "-" +
        n +
        ".jpg",
      quality: 90,
    });
  }
} finally {
  await browser.close();
}
