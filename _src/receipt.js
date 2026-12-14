export const adjustments = [
  ["Promoção", -300],
  ["Desconto", -200],
  ["Acréscimo", 100],
];
const products = [
  "ARROZ BRANCO",
  "FEIJAO CARIOCA",
  "MONSTRUOSO 473ML",
  "LEITE INTEGRAL",
  "OLEO DE SOJA",
  "MACARRAO",
  "BANANA PRATA",
  "TOMATE ITALIANO",
  "IOGURTE MORANGO",
  "PAO INTEGRAL",
];
const baskets = [
  [
    [1, 499],
    [1, 699],
    [1, 899],
    [1, 1099],
    [1, 1299],
    [1, 1499],
  ],
  [
    [1, 2490],
    [2, 849],
    [1, 1790],
    [2, 499],
    [1, 789],
    [1, 479],
    [0.742, 699],
    [0.486, 899],
    [2, 349],
    [1, 1090],
  ],
];
const money = (n) => (n / 100).toFixed(2).replace(".", ",");
export const currency = (n) => (n < 0 ? "-" : "") + "R$ " + money(Math.abs(n));
export function sale(mode, mask) {
  const items = baskets[mode].map(([qty, unit], i) => [
    products[i],
    qty,
    unit,
    Math.round(unit * qty),
  ]);
  // The scanned can closes the basket, keeping its original quantity and price.
  items.push(...items.splice(2, 1));
  const subtotal = items.reduce((sum, item) => sum + item[3], 0);
  const changes = mode
    ? [
        ["Descontos da loja", -350],
        ["Acrescimo da loja", 70],
      ]
    : [];
  adjustments.forEach(([name, value], i) => {
    if (mask & (1 << i)) changes.push([name, value]);
  });
  return {
    mode,
    mask,
    items,
    subtotal,
    changes,
    total: changes.reduce((sum, row) => sum + row[1], subtotal),
  };
}

export function receipt({ mode, items, subtotal, changes, total }) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 1720;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fffcf2";
  c.fillRect(0, 0, 900, 1720);
  c.fillStyle = "#161616";
  let y = 93;
  function text(value, x, size = 32, align = "left", bold = false) {
    c.textAlign = align;
    c.font = (bold ? "bold " : "") + size + "px monospace";
    c.fillText(value, x, y);
  }
  function center(str, size, bold = false) {
    text(str, 450, size, "center", bold);
    y += size + 12;
  }
  function line() {
    center("-----------------------------------------", 32);
  }
  center("MERCADO MONALISA", 59, true);
  center("COMPROVANTE DE VENDA", 38, true);
  center("DEMONSTRACAO  -  SEM VALOR FISCAL", 32);
  line();
  text(mode ? "SELF CHECKOUT  07" : "CAIXA  01", 40);
  text("14/12/2026   14:30", 860, 32, "right");
  y += 49;
  function columns(name, qty, price, amount, bold = false) {
    for (const [value, x] of [
      [name, 40],
      [qty, 506],
      [price, 676],
      [amount, 860],
    ])
      text(value, x, 32, x === 40 ? "left" : "right", bold);
    y += 45;
  }
  columns("ITEM", "QTD", "UNIT", "TOTAL", true);
  items.forEach(([name, qty, unit, value]) =>
    columns(name, String(qty).replace(".", ","), money(unit), money(value)),
  );
  line();
  function pair(label, value, size = 34) {
    text(label, 40, size, "left", true);
    text(money(value), 860, size, "right", true);
    y += size + 13;
  }
  pair("SUBTOTAL", subtotal);
  for (const [label, value] of changes) pair(label.toUpperCase(), value);
  y += 17;
  pair("TOTAL R$", total, 56);
  pair("CARTAO DE CREDITO", total);
  line();
  center("OBRIGADO PELA PREFERENCIA!", 34, true);
  const top = y + 5;
  for (let x = 154; x < 744; x += 6 + (x % 13))
    c.fillRect(x, top, 3 + (x % 6), 84);
  y = top + 122;
  center("MONALISA PDV  *  DEMO", 29);
  const cut = document.createElement("canvas");
  cut.width = 900;
  cut.height = y + 9;
  cut.getContext("2d").drawImage(canvas, 0, 0);
  return cut;
}
