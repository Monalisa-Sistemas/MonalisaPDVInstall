// Bundled with the QR encoder. Only files in the generated build manifest are public.
import { createServer } from "node:http";
import { createGzip } from "node:zlib";
import {
  createServer as createControl,
  createConnection,
  BlockList,
} from "node:net";
import { networkInterfaces } from "node:os";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import {
  readFileSync,
  createReadStream,
  realpathSync,
  statSync,
} from "node:fs";
import { resolve, join, sep, extname } from "node:path";
import QR from "qrcode/lib/core/qrcode.js";

const root = realpathSync(join(import.meta.dirname, "..", "site"));
const channel =
  "\\\\.\\pipe\\monalisa-v3-" +
  createHash("sha256").update(root.toLowerCase()).digest("hex").slice(0, 24);
const args = new Set(process.argv.slice(2));
const local = new BlockList();
for (const [ip, bits] of [
  ["192.168.0.0", 16],
  ["10.0.0.0", 8],
  ["172.16.0.0", 12],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
])
  local.addSubnet(ip, bits);
const lan = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n.family === "IPv4" && !n.internal && local.check(n.address))
  .map((n) => n.address);
const hosts = new Set(["localhost", "127.0.0.1", ...lan]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
  ".ktx2": "image/ktx2",
  ".wasm": "application/wasm",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
};
const files = new Set(
  JSON.parse(readFileSync(join(import.meta.dirname, "site.json"), "utf8")),
);
let port;
function send(req, res) {
  const error = (status) => res.writeHead(status).end();
  if (
    !local.check(req.socket.remoteAddress) ||
    !hosts.has(req.headers.host?.split(":")[0])
  )
    return error(403);
  if (!["GET", "HEAD"].includes(req.method)) return error(405);
  let name;
  try {
    name = decodeURIComponent(req.url.split("?")[0]);
  } catch {
    return error(400);
  }
  if (name === "/") name = "/index.html";
  const type = types[extname(name).toLowerCase()];
  if (!type || !files.has(name) || /[\\:\x00]/.test(name)) return error(404);
  let path, size, mtimeMs;
  try {
    path = realpathSync(resolve(root, "." + name));
    if (!path.startsWith(root + sep)) return error(403);
    ({ size, mtimeMs } = statSync(path));
  } catch {
    return error(404);
  }
  // Avoid re-sending unchanged files on F5. Compress the main bundle on the LAN.
  const gzip =
    size > 2048 &&
    /\.(?:js|mjs|css|html|json|svg|txt)$/i.test(path) &&
    /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers["accept-encoding"] || "");
  const etag = 'W/"' + size + "-" + mtimeMs + '"';
  res.setHeader("Vary", "Accept-Encoding");
  res.setHeader("ETag", etag);
  if (req.headers["if-none-match"] === etag) return res.writeHead(304).end();
  res.writeHead(200, {
    "Content-Type": type,
    ...(gzip ? { "Content-Encoding": "gzip" } : { "Content-Length": size }),
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(path);
  stream.on("error", () => res.destroy());
  if (gzip) {
    const compressor = createGzip({ level: 3 });
    compressor.on("error", () => res.destroy());
    stream.pipe(compressor).pipe(res);
    res.on("close", () => compressor.destroy());
  } else stream.pipe(res);
  res.on("close", () => stream.destroy());
}
function show(address) {
  const { modules } = QR.create(address, { errorCorrectionLevel: "M" });
  const { size } = modules;
  const light = (x, y) =>
    x < 0 || y < 0 || x >= size || y >= size || !modules.get(y, x);
  let output = "";
  for (let y = -4; y < size + 4; y += 2) {
    output += "    ";
    for (let x = -4; x < size + 4; x++)
      output += [" ", "▀", "▄", "█"][
        Number(light(x, y)) + 2 * Number(light(x, y + 1))
      ];
    output += "\n";
  }
  console.log("  Celular na mesma rede · " + address + "\n" + output);
}
function launch(info, existing = false) {
  const address = "http://localhost:" + info.port + "/";
  console.log(
    "\n  MONALISA PDV   /   PRÉVIA V3\n\n  Computador · " + address + "\n",
  );
  for (const ip of info.lan) show("http://" + ip + ":" + info.port + "/");
  if (!info.lan.length)
    console.log(
      "  Conecte o PC a uma rede privada e reinicie a demonstração para testar no celular.",
    );
  console.log(
    existing
      ? "  A prévia já estava ativa. Use Encerrar demonstração.cmd para desligar o servidor."
      : "  Mantenha esta janela aberta. Para sair, use Encerrar demonstração.cmd ou Ctrl+C.",
  );
  if (!args.has("--no-browser"))
    spawn("rundll32.exe", ["url.dll,FileProtocolHandler", address], {
      windowsHide: true,
      stdio: "ignore",
      detached: true,
    }).unref();
}
function command(stop) {
  return new Promise((resolve, reject) => {
    const socket = createConnection(channel, () =>
      socket.write(stop ? "stop" : "status"),
    );
    let json = "";
    socket.on("data", (d) => (json += d));
    socket.on("end", () => {
      try {
        resolve(JSON.parse(json));
      } catch (e) {
        reject(e);
      }
    });
    socket.setTimeout(3000, () =>
      socket.destroy(new Error("Servidor ocupado.")),
    );
    socket.once("error", (err) =>
      ["ENOENT", "ECONNREFUSED"].includes(err.code)
        ? resolve(null)
        : reject(err),
    );
  });
}
async function start() {
  const web = createServer(send);
  for (let p = 3210; p <= 65535; p++) {
    try {
      await new Promise((ok, fail) => {
        web.once("error", fail);
        web.listen(p, "0.0.0.0", () => {
          web.off("error", fail);
          ok();
        });
      });
      port = p;
      break;
    } catch (err) {
      if (!["EADDRINUSE", "EACCES"].includes(err.code)) throw err;
    }
  }
  if (!port) throw new Error("Nenhuma porta disponível.");
  const info = { port, lan };
  const close = () => {
    web.close();
    web.closeAllConnections();
    control.close();
  };
  const control = createControl((socket) => {
    socket.setTimeout(2000, () => socket.destroy());
    socket.on("error", () => socket.destroy());
    socket.once("data", (d) => {
      socket.end(JSON.stringify(info));
      if (d.toString() === "stop") close();
    });
  });
  control.listen(channel, () => launch(info));
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}
const stop = args.has("--stop");
const active = await command(stop);
if (stop)
  console.log(
    active ? "Demonstração encerrada." : "A demonstração já está encerrada.",
  );
else if (active) {
  launch(active, true);
  if (process.stdin.isTTY && !args.has("--no-browser")) {
    console.log("  Pressione Enter para fechar esta cópia da janela.");
    process.stdin.once("data", () => process.stdin.pause());
  }
} else await start();
