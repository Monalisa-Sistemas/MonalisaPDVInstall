// Checks the portable runtime outside the checkout. Never touches an installed preview.
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import {
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  existsSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:net";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const parent = resolve(tmpdir()),
  tmp = mkdtempSync(join(parent, "monalisa-check-"));
const fixture = join(tmp, "dist"),
  name = "Teste com espaços",
  folder = join(tmp, name);
const output = join(tmp, "extraido"),
  unpacked = join(output, name);
const exe = join(unpacked, "servidor", "node.exe"),
  entry = join(unpacked, "servidor", "serve.mjs");
const occupied = createServer();
let child;
try {
  mkdirSync(fixture);
  writeFileSync(join(fixture, "index.html"), "Monalisa PDV");
  writeFileSync(join(fixture, "ç.js"), "/* OK */".repeat(1024));
  writeFileSync(join(fixture, "bloqueado.db"), "nunca copiar");
  execFileSync(process.execPath, [
    join(import.meta.dirname, "package.mjs"),
    "--build",
    fixture,
    "--destino",
    folder,
    "--zip",
  ]);
  execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "Expand-Archive -LiteralPath $env:V3ZIP -DestinationPath $env:V3OUT",
    ],
    {
      env: { ...process.env, V3ZIP: folder + ".zip", V3OUT: output },
      windowsHide: true,
    },
  );
  assert.ok(existsSync(join(unpacked, "Abrir demonstração.cmd")));
  assert.ok(!existsSync(join(unpacked, "site", "bloqueado.db")));
  writeFileSync(join(unpacked, "site", "fora.html"), "indisponível");
  try {
    occupied.listen(3210, "0.0.0.0");
    await once(occupied, "listening");
  } catch (e) {
    if (e.code !== "EADDRINUSE") throw e;
  }
  child = spawn(exe, [entry, "--no-browser"], {
    stdio: ["ignore", "pipe", "inherit"],
    windowsHide: true,
  });
  const ended = once(child, "exit");
  let log = "";
  child.stdout.on("data", (s) => (log += s));
  for (let i = 0; i < 50 && !log.includes("Mantenha"); i++) await wait(100);
  const url = log.match(/http:\/\/localhost:(\d+)\//);
  assert.ok(url && Number(url[1]) > 3210, log);
  const base = url[0];
  const result = await fetch(base);
  assert.equal(await result.text(), "Monalisa PDV");
  const script = await fetch(base + "ç.js");
  assert.equal(script.status, 200);
  assert.equal(script.headers.get("content-encoding"), "gzip");
  assert.equal((await script.text()).length, 8192);
  assert.equal(
    (
      await fetch(base + "ç.js", {
        headers: { "If-None-Match": script.headers.get("etag") },
      })
    ).status,
    304,
  );
  for (const path of [
    "fora.html",
    "servidor/serve.mjs",
    "%2e%2e%2fservidor%2fserve.mjs",
    "bloqueado.db",
    "assets/",
  ])
    assert.equal((await fetch(base + path)).status, 404);
  assert.equal((await fetch(base, { method: "POST" })).status, 405);
  assert.equal((await fetch(base + "%ZZ")).status, 400);
  assert.equal(
    (await fetch(base, { method: "HEAD" })).headers.get("content-length"),
    "12",
  );
  const second = execFileSync(exe, [entry, "--no-browser"], {
    encoding: "utf8",
    timeout: 5000,
  });
  assert.ok(second.includes(base));
  const ip = log.match(/http:\/\/\d+\.\d+\.\d+\.\d+:\d+\//)?.[0];
  if (ip) {
    assert.ok(log.includes("█"));
    assert.equal(await (await fetch(ip)).text(), "Monalisa PDV");
  }
  execFileSync(exe, [entry, "--stop"], { timeout: 5000 });
  const [code] = await Promise.race([
    ended,
    wait(3000, null, { ref: false }).then(() => {
      throw Error("Stop timeout");
    }),
  ]);
  assert.equal(code, 0);
  console.log(
    "OK",
    base,
    ip,
    "ZIP UTF-8, diretório isolado, somente leitura, porta reserva, segunda abertura e encerramento.",
  );
} finally {
  if (occupied.listening) occupied.close();
  if (child && child.exitCode === null) {
    child.kill();
    await once(child, "exit");
  }
  if (
    tmp.startsWith(join(parent, "monalisa-check-")) &&
    resolve(tmp, "..") === parent
  )
    rmSync(tmp, { recursive: true, force: true, maxRetries: 3 });
}
