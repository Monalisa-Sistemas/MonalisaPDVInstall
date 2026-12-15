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
  await page.addStyleTag({
    content: "header, section, footer, .shade, nav {display:none!important}",
  });
  for (let n of process.argv.slice(4)) {
    console.log(
      n,
      await page.evaluate((k) => {
        review.jump(+k);
        return review.stats();
      }, n),
    );
    const [x, y, w, h] =
      n < 1.5
        ? [0.22, 0.12, 0.75, 0.8]
        : n < 2
          ? [0.46, 0.12, 0.405, 0.735]
          : n < 2.8
            ? [0.585, 0.397, 0.366, 0.3]
            : [0.421, 0.26, 0.46, 0.59];
    await page.screenshot({
      clip: {
        x: Math.round(width * x),
        y: Math.round(height * y),
        width: Math.round(width * w),
        height: Math.round(height * h),
      },
      path:
        process.env.OUT +
        "/v3-d" +
        (process.env.SELF ? "s" : "") +
        width +
        "-" +
        n +
        ".jpg",
      quality: 96,
    });
  }
} finally {
  await browser.close();
}
