import { chromium } from "@playwright/test";
import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
const src = process.env.CAPTURAS || "recordings",
  dest = process.env.OUT || "recordings/avaliacao";
await mkdir(dest, { recursive: true });
const result = JSON.parse(await readFile(join(src, "v3.json"))),
  v2 = JSON.parse(await readFile(join(src, "v2.json")));
const num = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const image = async (name) =>
  '<img alt="' +
  name +
  '" src="data:image/png;base64,' +
  (await readFile(join(src, name + ".png"))).toString("base64") +
  '">';
const names = ["fachada", "loja", "lata", "caixa", "leitura", "software"];
const titles = [
  "A loja desperta",
  "Entrada e corredores",
  "Monstruoso · 473 ml",
  "Tudo pronto no caixa",
  "Leitura e preço promocional",
  "A venda no Monalisa PDV",
];
let doc =
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>@page{size:1280px 814px;margin:0}*{box-sizing:border-box}body{font:20px Arial;margin:0;color:#f5f0e6;background:#062524}section{width:1280px;height:814px;break-after:page;padding:50px 62px}section:last-child{break-after:auto}header{display:flex;justify-content:space-between;color:#79e6bd;font:bold 16px Arial;letter-spacing:2px}h1{font:normal 47px Georgia;margin:16px 0 28px}main{display:grid;grid-template-columns:1fr 262px;align-items:center;gap:36px}img{width:100%;display:block}h2{color:#ff9252;font-size:20px}.duo{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:55px 0 36px}p{line-height:1.47;max-width:1000px}table{border-collapse:collapse;width:100%;color:#fff9ef}td,th{text-align:left;padding:9px 13px;border-bottom:1px solid #406963;font-size:18px}th{color:#ffb079}small{font-size:16px;color:#ceeee4}</style>';
let count = 0;
function head(t) {
  return (
    "<section><header>MONALISA PDV　/　PRÉVIA V3 <span>AVALIAÇÃO　·　" +
    String(++count).padStart(2, "0") +
    "</span></header><h1>" +
    t +
    "</h1>"
  );
}
doc +=
  head("Da maquete à entrada da loja") +
  '<div class="duo"><div><h2>V2 · Versão anterior</h2>' +
  (await image("v2-1366-fachada")) +
  "</div><div><h2>V3 · Nova experiência</h2>" +
  (await image("v3-1366-fachada")) +
  "</div></div><p>A câmera entra pela porta do supermercado e acompanha o Monstruoso até o leitor. Os dois percursos compartilham a entrada e a escolha do produto. A partir do caixa, cada compra segue até a aprovação e a impressão do cupom.</p><small>Capturas do Chrome em 1366 × 768 e 390 × 844. O celular foi emulado no computador.</small></section>";
for (const [i, name] of names.entries()) {
  doc +=
    head(titles[i]) +
    "<main>" +
    (await image("v3-1366-" + name)) +
    (await image("v3-390-" + name)) +
    "</main></section>";
  for (const w of [1366, 390])
    await copyFile(
      join(src, "v3-" + w + "-" + name + ".png"),
      join(dest, "0" + (i + 1) + "-" + name + "-" + w + ".png"),
    );
}
for (const [prefix, shots] of [
  ["", ["4.53", "pagamento", "cartao", "processando", "cupom", "final"]],
  [
    "self-",
    [
      "totem",
      "inicio",
      "feijao",
      "compras",
      "produtos",
      "monstruoso",
      "8.54",
      "software",
      "pagamento",
      "cartao",
      "processando",
      "cupom",
      "final",
    ],
  ],
]) {
  for (const [i, name] of shots.entries()) {
    doc +=
      head(
        (prefix ? "Self-checkout" : "PDV tradicional") +
          " · " +
          {
            4.53: "O operador guarda a lata",
            8.54: "A cliente guarda a lata",
            pagamento: "Escolha do pagamento",
            cartao: "Aproximação",
            processando: "Autorização",
            cupom: "Cupom",
            final: "Venda concluída",
            totem: "Totem",
            inicio: "Nove itens registrados",
            feijao: "As duas sacolas",
            compras: "Monstruoso na mão",
            produtos: "A cliente e a lata",
            monstruoso: "Leitura do Monstruoso",
            software: "Resumo da compra",
          }[name],
      ) + "<main>";
    for (const w of [1366, 390]) {
      const shot = name === "cartao" ? (prefix ? "11.58" : "7.58") : name;
      const f = "v3-" + prefix + w + "-" + shot;
      doc += await image(f);
      await copyFile(
        join(src, f + ".png"),
        join(
          dest,
          prefix +
            String(i + (prefix ? 4 : 7)).padStart(2, "0") +
            "-" +
            name +
            "-" +
            w +
            ".png",
        ),
      );
    }
    doc += "</main></section>";
  }
}
for (const route of ["pdv", "self"]) {
  doc +=
    head(
      (route === "self" ? "Self-checkout" : "PDV") +
        " · Desempenho no computador de teste",
    ) +
    "<table><tr><th>Janela</th><th>FCP</th><th>Transferência</th><th>Chamadas¹</th><th>Triângulos¹</th><th>Rolagem²</th><th>Quadro³</th></tr>";
  for (const r of result.records.filter((x) => x.route === route)) {
    doc +=
      "<tr>" +
      [
        r.width + " × " + r.height,
        r.entry.fcp + " ms",
        num(r.entry.bytes / 1000) + " kB",
        Math.max(...r.shots.map((s) => s.calls)),
        num(Math.max(...r.shots.map((s) => s.triangles))),
        r.forward ? num(r.forward.ms / 1000) + " s" : "—",
        r.forward ? num(r.forward.medianMs) + " ms" : "—",
      ]
        .map((v) => "<td>" + v + "</td>")
        .join("") +
      "</tr>";
  }
  doc +=
    "</table><p>Chrome com Intel Iris Xe, resolução de renderização adaptativa. A V2 transferiu " +
    num(v2[0].entry.bytes / 1000000) +
    " MB no primeiro acesso local. Referência anterior aos ajustes finais de modelos e velocidade de rolagem. A primeira pintura de conteúdo (FCP) pode incluir apenas texto.</p><small>¹ Máximo entre os enquadramentos amostrados.　² Ida até o fim com rolagem máxima.　³ Mediana durante o percurso.<br>As demais janelas foram verificadas em posições fixas. Celular físico e latência pelo Wi-Fi ainda precisam de medição.</small></section>";
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 814 },
  });
  await page.setContent(doc + "</html>");
  await page.pdf({
    path: join(dest, "Avaliacao-V3.pdf"),
    preferCSSPageSize: true,
    printBackground: true,
  });
  await page.screenshot({ path: join(dest, "Comparativo.png") });
} finally {
  await browser.close();
}
