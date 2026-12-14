import { readFile, writeFile } from "node:fs/promises";

// Pages serves the repository root. Keep the assets and the short tour in demo/.
const tour = await readFile("../demo/loja.html", "utf8");
await writeFile(
  "../index.html",
  tour.replace(
    "<head>",
    `<head>
    <base href="./demo/" />
    <script>
      if (location.hash === "#como-instalar")
        location.replace(new URL("instalar.html#como-instalar", document.baseURI));
    </script>`,
  ),
);
