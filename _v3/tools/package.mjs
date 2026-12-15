// Run after npm run build. The server is bundled once, and needs no npm or internet on the target PC.
import { execFileSync } from "node:child_process";
import { join, resolve, basename, dirname, relative, sep } from "node:path";
import { homedir } from "node:os";
import { parseArgs } from "node:util";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  readdirSync,
  copyFileSync,
  writeFileSync,
  statSync,
  realpathSync,
} from "node:fs";
import { rolldown } from "rolldown";

const { values } = parseArgs({
  options: {
    zip: { type: "boolean" },
    capturas: { type: "string" },
    destino: { type: "string" },
    build: { type: "string" },
    license: { type: "string" },
  },
});
const tools = import.meta.dirname;
const build = resolve(values.build ?? join(tools, "../../preview-v3"));
const dest = resolve(
  values.destino ?? join(homedir(), "Desktop", "Monalisa-PDV-V3-Offline"),
);
const server = join(dest, "servidor"),
  site = join(dest, "site"),
  captures = join(dest, "capturas");
const nodeLicense = resolve(
  values.license ?? join(tools, "node-" + process.version + "-LICENSE.txt"),
);
if (process.platform !== "win32")
  throw Error("Gere este pacote no Windows para usar o Node portátil.");
if (!existsSync(join(build, "index.html")))
  throw Error("Execute npm run build antes de empacotar.");
if (!existsSync(nodeLicense))
  throw Error(
    "Forneça o arquivo LICENSE do Node " + process.version + " com --license.",
  );
if (
  existsSync(dest) &&
  readdirSync(dest).length &&
  !existsSync(join(server, "site.json"))
)
  throw Error(
    "Destino ocupado por outra pasta. Use --destino para escolher um diretório novo.",
  );
for (const dir of [dest, server, site, captures]) {
  mkdirSync(dir, { recursive: true });
  if (realpathSync(dir).toLowerCase() !== dir.toLowerCase())
    throw Error("Use uma pasta local, sem links.");
}
const entries = [];
function add(name) {
  entries.push(join(basename(dest), name));
}
function copy(from, name) {
  const target = join(dest, name);
  mkdirSync(dirname(target), { recursive: true });
  if (!existsSync(target) || !readFileSync(from).equals(readFileSync(target)))
    copyFileSync(from, target);
  add(name);
}
function write(name, data) {
  writeFileSync(join(dest, name), data);
  add(name);
}
function files(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile())
    .map((file) => relative(dir, join(file.parentPath, file.name)))
    .filter((name) => !name.split(sep).some((part) => part.startsWith(".")));
}
const assets = files(build).filter((name) =>
  /\.(html|js|mjs|css|png|webp|avif|jpe?g|svg|ttf|woff2|glb|ktx2|wasm|mp3|ogg|wav|ico|json|txt)$/i.test(
    name,
  ),
);
for (const name of assets) copy(join(build, name), join("site", name));
write(
  "servidor/site.json",
  JSON.stringify(assets.map((name) => "/" + name.split(sep).join("/"))),
);
copy(process.execPath, "servidor/node.exe");
copy(nodeLicense, "servidor/Node-LICENSE.txt");
copy(join(tools, "../node_modules/qrcode/license"), "servidor/QR-LICENSE.txt");
copy(
  join(tools, "../node_modules/dijkstrajs/LICENSE.md"),
  "servidor/Dijkstra-LICENSE.txt",
);
const bundle = await rolldown({
  input: join(tools, "serve.mjs"),
  platform: "node",
});
await bundle.write({ file: join(server, "serve.mjs"), format: "esm" });
await bundle.close();
add("servidor/serve.mjs");
for (const action of ["Abrir", "Encerrar"]) {
  const cmd = [
    "@echo off",
    "setlocal",
    "chcp 65001 >nul",
    "title Monalisa PDV - V3",
    'pushd "%~dp0"',
    '"servidor\\node.exe" "servidor\\serve.mjs"' +
      (action === "Encerrar" ? " --stop" : ""),
    "if errorlevel 1 pause",
    "popd",
    "endlocal",
    "",
  ];
  write(action + " demonstração.cmd", cmd.join("\r\n"));
}
copy(join(tools, "instrucoes.html"), "instrucoes.html");
const source = resolve(values.capturas ?? captures);
for (const file of files(source).filter((name) =>
  /\.(png|jpe?g|avif|webp|mp4|webm|pdf|txt|md|json)$/i.test(name),
)) {
  const target = join("capturas", file);
  if (source === captures) add(target);
  else copy(join(source, file), target);
}
if (!entries.some((e) => e.includes(sep + "capturas" + sep))) add("capturas");
console.log(
  dest,
  "·",
  assets.length,
  "arquivos do site ·",
  assets.reduce((n, s) => n + statSync(join(site, s)).size, 0),
  "bytes",
);
if (values.zip) {
  const filename = dest + ".zip";
  // Write UTF-8 ZIP names explicitly. The Windows tar default code page breaks the launcher accents.
  const zipScript = `
 $ErrorActionPreference = 'Stop'
 Add-Type -AssemblyName System.IO.Compression.FileSystem
 Add-Type -AssemblyName System.IO.Compression
 $reader = [IO.StreamReader]::new([Console]::OpenStandardInput(),[Text.Encoding]::UTF8)
 $spec = ConvertFrom-Json -InputObject $reader.ReadToEnd()
 $file = [IO.File]::Create($spec.filename)
 try {
  $archive = [IO.Compression.ZipArchive]::new($file, [IO.Compression.ZipArchiveMode]::Create, $true, [Text.Encoding]::UTF8)
  try {
   foreach ($name in $spec.entries) {
    $source = [IO.Path]::Combine($spec.parent, $name)
    if ([IO.Directory]::Exists($source)) { $null = $archive.CreateEntry($name + '/') }
    else { $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $source, $name) }
   }
  } finally { $archive.Dispose() }
 } finally { $file.Dispose() }
 `;
  execFileSync(
    "powershell.exe",
    ["-NoProfile", "-NonInteractive", "-Command", zipScript],
    {
      windowsHide: true,
      input: JSON.stringify({
        filename,
        parent: dirname(dest),
        entries: entries.map((e) => e.split(sep).join("/")),
      }),
    },
  );
  console.log(filename, "·", statSync(filename).size, "bytes");
}
