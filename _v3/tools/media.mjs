import { chromium } from "@playwright/test";
import { writeFile, mkdir, readFile } from "node:fs/promises";
import { once } from "node:events";
import { spawn } from "node:child_process";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const self = process.argv.includes("--self");
const nameStem = self ? "/Monalisa-Self-V3" : "/Monalisa-V3";
const url =
  (process.env.URL || "http://127.0.0.1:3220/") +
  (self ? "?review&self" : "?review");
async function prepare(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", console.error);
  await page.goto(url);
  await page.waitForFunction(() => window.review?.stats().calls > 0);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const fps = 24;
const timeline = [
  [0, 0, 32],
  [0, 1, 83],
  [1, 1.55, 42],
  [1.55, 2, 66],
  [2, 2.21, 29],
  [2.21, 3, 47],
  ...(self
    ? [
        [3, 4, 61],
        [4, 5, 63],
        [5, 6, 65],
        [6, 7, 74],
        [7, 7.45, 28],
        [7.45, 8, 42],
        [8, 9, 62],
      ]
    : [
        [3, 4, 73],
        [4, 4, 14],
        [4, 5, 58],
      ]),
  ...[
    [0, 0, 23],
    [0, 1, 43],
    [1, 2, 51],
    [2, 3, 43],
    [3, 4, 51],
    [4, 4, 22],
    [4, 5, 36],
    [5, 5, 24],
  ].map(([a, b, k]) => [a + (self ? 9 : 5), b + (self ? 9 : 5), k]),
].flatMap(([from, to, frames]) =>
  Array.from(
    { length: frames },
    (_, i) =>
      from + (to - from) * (0.5 - 0.5 * Math.cos((i / frames) * Math.PI)),
  ),
);

// Render the same local Web Audio graph as the live site. Suspending the
// offline context advances its own clock, independently of capture speed.
async function soundtrack(page, dest) {
  const hz = 48000;
  const source = await readFile(
    new URL("../src/sound.js", import.meta.url),
    "base64",
  );
  const encoded = await page.evaluate(
    async ({ source, hz, fps, timeline, self }) => {
      const { ambience, cues } = await import(
        "data:text/javascript;base64," + source
      );
      const context = new OfflineAudioContext(
        1,
        Math.round((hz * timeline.length) / fps),
        hz,
      );
      await ambience(context, timeline[0], true);
      for (let i = 1; i < timeline.length; i++) {
        const p = timeline[i];
        if (p === timeline[i - 1]) continue;
        context.suspend(i / fps).then(() => {
          ambience(context, p, true);
          cues(context, self, timeline[i - 1], p);
          return context.resume();
        });
      }
      const audio = await context.startRendering();
      const samples = audio.getChannelData(0);
      const pcm = new Uint8Array(samples.length * 2);
      const view = new DataView(pcm.buffer);
      // Leave headroom for AAC and fade the ambient bed into the final frame.
      for (let i = 0; i < samples.length; i++) {
        const envelope = Math.min(1, (samples.length - 1 - i) / (0.48 * hz));
        const value = samples[i] * envelope * 4;
        if (!Number.isFinite(value) || Math.abs(value) >= 1)
          throw Error("Invalid audio amplitude");
        view.setInt16(2 * i, Math.round(value * 32767), true);
      }
      let bytes = "";
      for (let i = 0; i < pcm.length; i += 16384)
        bytes += String.fromCharCode(...pcm.subarray(i, i + 16384));
      return btoa(bytes);
    },
    { source, hz, fps, timeline, self },
  );
  const pcm = Buffer.from(encoded, "base64");
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(pcm.length + 36, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(hz, 24);
  header.writeUInt32LE(hz * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  const file = dest + nameStem + ".wav";
  await writeFile(file, Buffer.concat([header, pcm]));
  console.log(file, (timeline.length / fps).toFixed(2) + " s");
  return file;
}
try {
  const openingOnly = process.argv.includes("--opening");
  if (openingOnly || process.argv.includes("--posters")) {
    const assets = [];
    // Render the full field of view used by each opening camera. The
    // browser crops it about the projection centre (see style.css).
    if (!self)
      for (const [name, w, h] of [
        ["d", 2560, 720],
        ["t", 960, 900],
        ["m", 1000, 1100],
      ]) {
        const page = await prepare(w, h);
        const img = await page.evaluate(() => {
          review.jump(0, 0);
          return document.querySelector("#scene").toDataURL("image/webp", 0.88);
        });
        assets.push([
          "public/" + name + "0.webp",
          Buffer.from(img.split(",")[1], "base64"),
        ]);
        await page.close();
      }
    if (!openingOnly)
      for (const [name, w, h] of [
        ["d", 1440, 810],
        ["m", 600, 1298],
      ]) {
        const page = await prepare(w, h);
        for (let i = self ? 3 : 1; i <= (self ? 14 : 10); i++) {
          const img = await page.evaluate((n) => {
            // Capture the reference camera. The portrait layout fits the
            // still between the tabs and caption when it is displayed.
            review.jump(n, 0, { poster: true });
            return document
              .querySelector("#scene")
              .toDataURL("image/webp", 0.86);
          }, i);
          assets.push([
            "public/" + (self ? "s-" : "") + name + i + ".webp",
            Buffer.from(img.split(",")[1], "base64"),
          ]);
        }
        await page.close();
      }
    for (const [file, data] of assets) await writeFile(file, data);
  } else if (process.argv.includes("--audio")) {
    const dest = process.env.OUT || "recordings";
    await mkdir(dest, { recursive: true });
    await soundtrack(await browser.newPage(), dest);
  } else {
    const dest = process.env.OUT || "recordings";
    await mkdir(dest, { recursive: true });
    const page = await prepare(1280, 720);
    const wav = await soundtrack(page, dest);
    const writer = spawn(
      ffmpeg.path,
      [
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-r",
        String(fps),
        "-c:v",
        "mjpeg",
        "-i",
        "pipe:0",
        "-i",
        wav,
        "-c:a",
        "aac",
        "-b:a",
        "160k",
        "-shortest",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-crf",
        "18",
        "-movflags",
        "+faststart",
        dest + nameStem + ".mp4",
      ],
      { stdio: ["pipe", "inherit", "inherit"], windowsHide: true },
    );
    const finish = once(writer, "exit");
    for (const [i, p] of timeline.entries()) {
      await page.evaluate(
        ([pos, seconds]) => review.jump(pos, seconds),
        [p, i / fps],
      );
      const jpg = await page.screenshot({ type: "jpeg", quality: 95 });
      if (!writer.stdin.write(jpg)) await once(writer.stdin, "drain");
      if (i % fps === 0) console.log("frame", i);
    }
    writer.stdin.end();
    if ((await finish)[0]) throw Error("ffmpeg");
  }
} finally {
  await browser.close();
}
