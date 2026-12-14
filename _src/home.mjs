import { readFile, writeFile } from "node:fs/promises";

// Pages serves the repository root. Resolve all assets relative to demo/.
const tour = await readFile("../demo/loja.html", "utf8");
await writeFile(
  "../index.html",
  tour.replace(
    "<head>",
    `<head>
    <base href="./demo/" />
    <script>
      function openInstallGuide() {
        if (location.hash === "#como-instalar")
          location.replace(new URL("instalar.html#como-instalar", document.baseURI));
      }
      window.addEventListener("hashchange", openInstallGuide);
      openInstallGuide();
    </script>`,
  ),
);
