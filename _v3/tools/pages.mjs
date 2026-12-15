// Pages serves the repository root. Keep all V3 assets together and
// leave the V2 sources and the installer's stable URL untouched.
import { readFile, writeFile } from "node:fs/promises";
const repo = new URL("../../", import.meta.url);
const file = (path) => new URL(path, repo);
const entry = file("demo/v3/index.html");
const original = await readFile(entry, "utf8");
const home = original
  .replace(
    "<head>",
    `<head>
    <base href="./demo/v3/" />
    <script>
      function installGuide() {
        if (location.hash === "#como-instalar")
          location.replace(new URL("../instalar.html#como-instalar", document.baseURI));
      }
      window.addEventListener("hashchange", installGuide);
      installGuide();
    </script>`,
  )
  .replace('data-route="pdv" href="./"', 'data-route="pdv" href="../../"')
  .replace(
    'data-route="self" href="?self"',
    'data-route="self" href="../../?self"',
  );
if (
  !home.includes('<base href="./demo/v3/"') ||
  !home.includes('href="../../?self"') ||
  !home.includes('href="../../"')
)
  throw Error("Invalid Pages entry");
const redirect = (path) => `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Monalisa PDV</title>
  <script>
    const home = new URL("${path}", location.href);
    home.search = location.search;
    home.hash = location.hash;
    location.replace(home);
  </script>
</head>
<body><a href="${path}">Abrir o Monalisa PDV</a></body>
</html>
`;
await writeFile(file("index.html"), home);
await writeFile(entry, redirect("../../"));
await writeFile(file("demo/loja.html"), redirect("../"));
