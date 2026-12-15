import {
  money,
  canPrice,
  selfLines,
  selfFee,
  selfDiscount,
  selfTotal,
} from "./pricing.js";
import { feedOrigin } from "./thermal.js";
import { cardHand } from "./cardHand.js";
import * as T from "three";
import { texture, decal } from "./parts.js";

const ease = (p, a, b) => T.MathUtils.smoothstep(p, a, b);

// Preserve the real Flutter layout, replacing only sale values and the
// keyboard focus baked into the screenshot.
async function checkoutScreens() {
  const [payment, print] = await Promise.all(
    [2, 3].map(async (n) => {
      const img = new Image();
      img.src = import.meta.env.BASE_URL + "screens/payment/pdv" + n + ".png";
      await img.decode();
      return img;
    }),
  );
  const frames = texture(1366, 768, (g) => g.drawImage(payment, 0, 0));
  const g = frames.image.getContext("2d");
  let previous;
  return (state) => {
    if (state === previous) return frames;
    previous = state;
    if (state === "approved") {
      g.drawImage(print, 0, 0);
      g.fillStyle = "#d5f8e9";
      g.beginPath();
      g.roundRect(520, 167, 326, 47, 24);
      g.fill();
      g.fillStyle = "#075a49";
      g.font = "800 19px Manrope, sans-serif";
      g.textAlign = "center";
      g.fillText("Crédito aprovado  ·  R$ 55,94", 683, 198);
    } else {
      g.drawImage(payment, 0, 0);
      // Use another unselected tile as the background for cash.
      g.drawImage(payment, 26, 382, 284, 89, 26, 478, 284, 89);
      g.fillStyle = "white";
      g.fillRect(75, 503, 119, 45);
      g.fillStyle = "#103658";
      g.font = "600 14px Manrope, sans-serif";
      g.textAlign = "left";
      g.fillText("Dinheiro", 79, 528);
      g.fillStyle = "#eaf5f3";
      g.fillRect(39, 509, 28, 26);
      g.fillStyle = "#007f76";
      g.font = "800 18px Manrope,sans-serif";
      g.fillText("$", 47, 529);
      g.fillStyle = "#1a2e59";
      g.fillRect(1178, 223, 157, 47);
      g.fillRect(1022, 283, 100, 29);
      g.fillStyle = "white";
      g.font = "800 32px Manrope,sans-serif";
      g.textAlign = "right";
      g.fillText("R$ 55,94", 1333, 258);
      g.font = "800 17px Manrope,sans-serif";
      g.fillText("R$ 55,94", 1098, 302);
      if (state === "credit") {
        g.beginPath();
        g.roundRect(28, 383, 279, 85, 9);
        g.fillStyle = "#2860ff18";
        g.fill();
        g.strokeStyle = "#2860ff";
        g.lineWidth = 2;
        g.stroke();
        g.fillStyle = "#2860ff";
        g.beginPath();
        g.arc(287, 402, 11, 0, 2 * Math.PI);
        g.fill();
        g.strokeStyle = "white";
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(282, 402);
        g.lineTo(286, 406);
        g.lineTo(292, 398);
        g.stroke();
      }
    }
    frames.needsUpdate = true;
    return frames;
  };
}

function padDisplay(pad, self) {
  const map = texture(512, 356, () => {});
  const g = map.image.getContext("2d");
  const lcd = decal(pad, map, 0.994, 0.693, 0, 0.397, -0.52);
  lcd.rotation.x = -Math.PI / 2;
  lcd.visible = false;
  let last = 0;
  return (phase) => {
    if (phase === last) return;
    last = phase;
    lcd.visible = phase !== 0;
    if (!phase) return;
    const approved = phase === 3;
    const grad = g.createLinearGradient(0, 0, 480, 356);
    grad.addColorStop(0, approved ? "#0e6d54" : "#174743");
    grad.addColorStop(1, "#071e21");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 356);
    g.fillStyle = "#98ebce";
    g.font = "800 24px Manrope,sans-serif";
    g.textAlign = "left";
    g.fillText("Monalisa", 26, 44);
    g.textAlign = "right";
    g.fillText("CRÉDITO", 486, 44);
    g.fillStyle = "#73b5aa";
    g.fillRect(25, 65, 462, 1);
    g.fillStyle = "#fff9ef";
    g.font = "800 67px Manrope,sans-serif";
    g.textAlign = "center";
    g.fillText(self ? "R$ " + money(selfTotal) : "R$ 55,94", 256, 162);
    g.fillStyle = "#a0f7d6";
    g.font = "800 38px Manrope,sans-serif";
    g.fillText(
      ["", "Aproxime o cartão", "Processando…", "Aprovado"][phase],
      256,
      238,
    );
    g.fillStyle = "#d6eae3";
    g.font = "600 23px Manrope,sans-serif";
    g.fillText(
      [
        "",
        "Pagamento por aproximação",
        "Aguarde a confirmação",
        "Retire o comprovante",
      ][phase],
      256,
      300,
    );
    map.needsUpdate = true;
  };
}

function cardArt(g, w, h) {
  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#ffb754");
  bg.addColorStop(0.47, "#ff782d");
  bg.addColorStop(1, "#cd3920");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    g.moveTo(371 + i * 16, 684);
    g.bezierCurveTo(740 + i * 7, 400, 370 + i * 11, 90, 1100, 260 + i * 11);
    g.strokeStyle = i % 4 === 0 ? "#ffe6bdad" : "#ffecd56e";
    g.lineWidth = 2;
    g.stroke();
  }
  const ink = "#291e18";
  g.fillStyle = ink;
  g.font = "800 78px Manrope,sans-serif";
  g.fillText("Monalisa", 70, 129);
  g.font = "700 46px Manrope,sans-serif";
  g.fillText("••••   0128", 72, 559);
  g.font = "800 29px Manrope,sans-serif";
  g.fillStyle = "#fff6dd";
  g.fillText("D E M O", 440, 559);
  for (const r of [36, 61, 86, 111]) {
    g.beginPath();
    g.arc(820, 115, r, -0.58, 0.58);
    g.strokeStyle = ink;
    g.lineWidth = 11;
    g.stroke();
  }
  g.save();
  g.translate(76, 247);
  const foil = g.createLinearGradient(0, 0, 188, 148);
  ["#b17f42", "#ffe9a6", "#caa760", "#fff6bb", "#bd8632"].forEach((v, i) =>
    foil.addColorStop(i / 4, v),
  );
  g.beginPath();
  g.roundRect(0, 0, 188, 148, 26);
  g.fillStyle = foil;
  g.fill();
  g.strokeStyle = "#81572f";
  g.lineWidth = 4;
  g.stroke();
  g.stroke(
    new Path2D(
      "M44 0L69 28H119L144 0 M44 148L69 120H119L144 148 M69 28V120 M119 28V120 M0 49H69 M119 49H188 M0 99H69 M119 99H188",
    ),
  );
  g.restore();
  // A contact shadow fixed to the thumb pad instead of a shadow map pass.
  g.translate(w / 2, h / 2);
  g.translate(257, 134);
  g.rotate(0.17);
  g.scale(1.55, 1);
  const shadow = g.createRadialGradient(0, 0, 30, 0, 0, 153);
  shadow.addColorStop(0, "#6d2818b3");
  shadow.addColorStop(0.57, "#76291e75");
  shadow.addColorStop(1, "#74292000");
  g.fillStyle = shadow;
  g.fillRect(-166, -166, 332, 332);
}

function bankCard(pad) {
  const shape = new T.Shape();
  const w = 1.28,
    h = 0.808,
    x = w / 2,
    y = h / 2,
    r = 0.073;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.01,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 1,
    curveSegments: 5,
  });
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  const card = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map: texture(1024, 646, (g, w, h) => cardArt(g, w, h)),
      metalness: 0.16,
      roughness: 0.36,
    }),
  );
  card.rotation.order = "YXZ";
  cardHand(card);
  pad.add(card);
  return (p) => {
    card.visible = p > 2 && p < 3.2;
    if (!card.visible) return;
    const away = (1 - ease(p, 2, 2.63) + ease(p, 2.954, 3.2)) ** 1.65;
    // Arc in from the customer's side, clear of both printer and CTA.
    const arc = 4 * away * (1 - away);
    card.position.set(
      0.29 + away * 4.85,
      0.691 + away * 0.88 + arc * 0.085,
      0.492 + away * 2.06 + arc * 0.46,
    );
    card.rotation.set(
      -1.5 + away * 0.11,
      -0.24 - away * 0.23,
      0.04 + away * 0.15,
    );
  };
}

function receipt(self) {
  const lines = self
    ? selfLines
    : [
        ["Arroz branco tipo 1", 1, 499],
        ["Feijão carioca", 1, 699],
        ["Leite integral", 1, 1099],
        ["Óleo de soja", 1, 1299],
        ["Macarrão espaguete", 1, 1499],
        ["Monstruoso 473 ml", 1, canPrice],
      ];
  const subtotal = lines.reduce(
    (s, [, qty, cents]) => s + Math.round(qty * cents),
    0,
  );
  const discounts = self ? selfDiscount : 500;
  const fee = self ? selfFee : 100;
  const total = subtotal - discounts + fee;
  const leader = self ? 246 : 0;
  const height = (self ? 1536 : 1344) + leader;
  return texture(768, height, (g, w, h) => {
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, w, h);

    // Keep the header below the recessed lip, where it faces the reader.
    g.translate(0, leader);
    g.fillStyle = "#22201e";
    function text(v, x, y, size, bold = false, align = "left") {
      g.font = (bold ? "bold " : "") + size + "px Consolas,monospace";
      g.textAlign = align;
      g.fillText(v, x, y);
    }
    const center = (v, y, size, bold) =>
      text(v, w / 2, y, size, bold, "center");
    const right = (v, y, size, bold) => text(v, 720, y, size, bold, "right");
    const divider = (y) => {
      g.beginPath();
      g.setLineDash([10, 8]);
      g.moveTo(42, y);
      g.lineTo(726, y);
      g.lineWidth = 2;
      g.strokeStyle = "#534f49";
      g.stroke();
    };
    center("MERCADO MONALISA", 104, 52, true);
    center("COMPROVANTE DE VENDA", 155, 32);
    center("DEMONSTRAÇÃO • SEM VALOR FISCAL", 202, 28, true);
    divider(232);
    text(self ? "AUTOATENDIMENTO 01" : "CAIXA 01", 48, 276, 28);
    right("VENDA 000128", 276, 28);
    divider(302);
    text("PRODUTO", 48, 342, 26, true);
    text("QTD", 434, 342, 26, true, "right");
    text("UNIT.", 573, 342, 26, true, "right");
    right("TOTAL", 342, 26, true);
    let y = 395;
    for (const [name, qty, price] of lines) {
      text(name, 48, y, 25);
      text(String(qty).replace(".", ","), 434, y, 25, false, "right");
      text(money(price), 573, y, 25, false, "right");
      right(money(Math.round(qty * price)), y, 25, true);
      y += 48;
    }
    divider(y - 14);
    function row(title, value, size = 30, bold = false) {
      y += size + 18;
      text(title, 48, y, size, bold);
      right(value, y, size, bold);
    }
    row("Subtotal", money(subtotal));
    row("Descontos e promoções", "-" + money(discounts));
    row("Acréscimo", "+" + money(fee));
    y += 28;
    divider(y);
    row("TOTAL R$", money(total), 54, true);
    row("Cartão de crédito", money(total));
    divider(y + 28);
    center("Obrigado pela preferência!", y + 91, 32, true);
    for (let x = 110, i = 0; x < 658; i++) {
      const bar = 3 + ((i * 17 + i * i * 3) % 11);
      g.fillRect(x, y + 126, bar, 88);
      x += bar + 4 + (i % 3);
    }
    center("MONALISA   •   000128", y + 253, 26);
    g.resetTransform();
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x < w; x += 12) {
      g.lineTo(x + 6, h - 8);
      g.lineTo(x + 12, h);
    }
    g.fill();
  });
}

// The cut edge feeds first. Keep the strip's UV scale fixed so letters are
// printed progressively rather than squeezed into the emerging paper.
function paperFeed(till, self) {
  // Each rig has its own world scale. Use the corresponding roll width
  // and stop feeding when the arc length matches the artwork aspect ratio.
  const map = receipt(self);
  const w = self ? 0.344 : 0.496;
  const length = (w * map.image.height) / map.image.width;
  const path = new T.CatmullRomCurve3(
    (self
      ? [
          [0, 0],
          [0.058, 0],
          [0.111, -0.017],
          [0.151, -0.095],
          [0.164, -0.305],
          [0.179, -0.59],
          [0.222, -0.678],
          [0.292, -0.733],
        ]
      : [
          [0, 0],
          [0.089, -0.002],
          [0.176, -0.045],
          [0.309, -0.162],
          [0.44, -0.225],
          [0.544, -0.241],
          [0.652, -0.239],
          [0.76, -0.207],
          [0.95, -0.134],
        ]
    ).map(([z, y]) => new T.Vector3(0, y, z)),
  );
  const travel = length / path.getLength();
  const count = 56;
  const geom = new T.PlaneGeometry(w, 1, 1, count);
  const { position, uv } = geom.attributes;
  const mat = new T.MeshBasicMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.5,
    toneMapped: false,
    vertexColors: true,
  });
  const slip = new T.Mesh(geom, mat);
  slip.position.set(...feedOrigin(self));
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
  geom.setAttribute("color", color);
  const sample = new T.Vector3();
  slip.frustumCulled = false;
  till.add(slip);
  let last = -1;
  return (amount) => {
    if (amount === last) return;
    last = amount;
    slip.visible = amount > 0;
    if (!slip.visible) return;
    for (let j = 0; j <= count; j++) {
      const t = (amount * j) / count;
      path.getPointAt(t * travel, sample);
      const shade = 0.71 + 0.29 * ease(t, 0, 0.1) - 0.075 * ease(t, 0.74, 1);
      for (let i = 2 * j; i < 2 * j + 2; i++) {
        position.setXYZ(i, position.getX(i), sample.y, sample.z);
        uv.setY(i, amount - t);
        color.setXYZ(i, shade, shade, shade);
      }
    }
    position.needsUpdate = uv.needsUpdate = color.needsUpdate = true;
  };
}

export async function settlement(till, self, screen, pad, setScreen) {
  const view = self ? screen : await checkoutScreens();
  const terminal = padDisplay(pad, self);
  const tap = bankCard(pad);
  const print = paperFeed(till, self);
  return function update(p) {
    if (p >= 0.55)
      setScreen(
        view(p >= 3.36 ? "approved" : p >= 1.31 ? "credit" : "payment"),
      );
    terminal(p >= 3.36 ? 3 : p >= 2.66 ? 2 : p >= 1.95 ? 1 : 0);
    tap(p);
    print(ease(p, 3.55, 4));
  };
}
