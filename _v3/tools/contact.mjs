import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";
const [name, stem, cols, ...frames] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: {
      width: (stem.includes("390") ? 192 : 360) * cols,
      height: 280 * Math.ceil(frames.length / cols),
    },
  });
  const pictures = await Promise.all(
    frames.map(
      async (f) =>
        '<figure><img src="data:image/jpeg;base64,' +
        (
          await readFile(process.env.OUT + "/v3-" + stem + "-" + f + ".jpg")
        ).toString("base64") +
        '"><figcaption>' +
        f +
        "</figcaption></figure>",
    ),
  );
  await page.setContent(
    "<style>body{margin:0;background:#062524;display:grid;grid-template-columns:repeat(" +
      cols +
      ",1fr);color:#fff9ef;font:bold 12px Arial}figure{margin:2px}img{display:block;width:100%}figcaption{padding:4px}</style>" +
      pictures.join(""),
  );
  await page
    .locator("body")
    .screenshot({ path: process.env.OUT + "/" + name + ".jpg", quality: 94 });
} finally {
  await browser.close();
}
