import { CanvasTexture, SRGBColorSpace } from "three";

import {
  money,
  selfTotals,
  selfDiscount,
  selfTotal,
  selfFee,
  discountAt,
  canPrice,
  canDiscount,
} from "./pricing.js";
export { selfTotals };

// Flutter capture coordinates, measured from the top-left corner of the glass.
export const creditBounds = {
  x: 40 / 768,
  y: 632 / 1366,
  width: 338 / 768,
  height: 193 / 1366,
};

async function capture(name) {
  const img = new Image();
  img.src = import.meta.env.BASE_URL + "screens/self/self" + name + ".png";
  await img.decode();
  return img;
}

function drawCan(g) {
  g.fillStyle = "#f2f6ff";
  g.fillRect(95, 936, 76, 20);
  g.fillRect(610, 912, 88, 48);
  g.textAlign = "left";
  g.fillStyle = "#607293";
  g.font = "500 11px Manrope,sans-serif";
  g.fillText("R$ " + money(canPrice) + " / un", 97, 951);
  g.textAlign = "right";
  g.font = "800 11px Manrope,sans-serif";
  g.fillText("R$ " + money(canPrice), 692, 929);
  g.fillRect(654, 925, 38, 1);
  g.fillStyle = "#10244f";
  g.font = "800 19px Manrope,sans-serif";
  const price = money(canPrice - canDiscount);
  g.fillText(price, 692, 950);
  const symbolRight = 689 - g.measureText(price).width;
  g.font = "700 13px Manrope,sans-serif";
  g.fillText("R$", symbolRight, 950);
  g.fillStyle = "#edf6f2";
  g.fillRect(196, 940, 113, 14);
  g.fillStyle = "#00525a";
  g.font = "600 12px Manrope,sans-serif";
  g.fillText("Desconto −R$ " + money(canDiscount), 306, 951, 109);
}

function drawPayment(g) {
  g.fillStyle = "white";
  g.fillRect(75, 255, 170, 68);
  g.textAlign = "left";
  g.fillStyle = "#285fff";
  g.font = "800 56px Manrope,sans-serif";
  g.fillText(money(selfTotal), 78, 307);
  g.fillStyle = "#edf6f2";
  g.fillRect(65, 333, 142, 19);
  g.fillStyle = "#00765a";
  g.font = "600 11px Manrope,sans-serif";
  g.fillText("Você economizou R$ " + money(selfDiscount), 67, 347, 137);
}

function drawCart(g, count) {
  if (count < 10) {
    // Reuse all original names, unit prices, quantities and row actions.
    const bottom = 329 + count * 64;
    g.fillStyle = "white";
    g.fillRect(20, bottom, 728, 971 - bottom);
    g.fillRect(112, 253, 84, 28);
    g.fillStyle = "#edf6f2";
    g.beginPath();
    g.roundRect(114, 256, 74, 23, 5);
    g.fill();
    g.fillStyle = "#00525a";
    g.font = "600 11px Manrope,sans-serif";
    g.textAlign = "center";
    g.fillText(count === 1 ? "1 produto" : count + " produtos", 151, 272);

    // Highlight only the most recent scan, as on the Flutter screen.
    g.fillStyle = "#2b61ff10";
    g.fillRect(20, bottom - 64, 728, 64);
    g.fillStyle = "#2960ff";
    g.fillRect(20, bottom - 64, 3, 64);
  } else drawCan(g);
  g.fillStyle = "#f8fafd";
  g.fillRect(487, 1301, 224, 57);
  g.fillStyle = "#285fff";
  g.textAlign = "right";
  g.font = "800 44px Manrope,sans-serif";
  const value = money(selfTotals[count]);
  g.fillText(value, 692, 1337);
  const symbolRight = 686 - g.measureText(value).width;
  g.font = "800 21px Manrope,sans-serif";
  g.fillText("R$", symbolRight, 1337);

  if (count < 4) {
    g.fillStyle = "#f7f9fc";
    g.fillRect(18, 1265, 154, 23);
  } else {
    g.fillStyle = "#edf6f2";
    g.fillRect(44, 1267, 120, 18);
    g.textAlign = "left";
    g.fillStyle = "#00525a";
    g.font = "600 12px Manrope,sans-serif";
    g.fillText("Descontos −R$ " + money(discountAt(count)), 46, 1281);
  }
  if (count >= 9) {
    g.fillStyle = "#eaf0ff";
    g.beginPath();
    g.roundRect(175, 1267, 148, 18, 5);
    g.fill();
    g.fillStyle = "#254998";
    g.font = "600 12px Manrope,sans-serif";
    g.textAlign = "left";
    g.fillText("Acréscimo +R$ " + money(selfFee), 185, 1281);
  }
}

function selectCredit(g) {
  g.beginPath();
  g.roundRect(40, 632, 338, 193, 10);
  g.fillStyle = "#2860ff16";
  g.fill();
  g.strokeStyle = "#2860ff";
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = "#2860ff";
  g.beginPath();
  g.arc(350, 660, 16, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(342, 660);
  g.lineTo(348, 666);
  g.lineTo(358, 654);
  g.strokeStyle = "white";
  g.lineCap = "round";
  g.stroke();
}

// One canvas for the entire journey. Its current frame is also available as
// screen(state).image for a full-resolution overlay outside the WebGL stage.
export async function selfSale() {
  const [welcome, empty, cart, payment, approved] = await Promise.all(
    [0, "Vazio", 1, 2, 3].map(capture),
  );
  const canvas = document.createElement("canvas");
  canvas.width = cart.naturalWidth;
  canvas.height = cart.naturalHeight;
  const g = canvas.getContext("2d", { alpha: false });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const frames = { welcome, 0: empty, payment, credit: payment, approved };
  let last;
  return function screen(state = "welcome") {
    if (last === state) return texture;
    g.drawImage(frames[state] ?? cart, 0, 0);
    if (typeof state === "number" && state > 0) drawCart(g, state);
    if (state === "payment" || state === "credit") drawPayment(g);
    if (state === "credit") selectCredit(g);
    if (state === "approved") {
      g.textAlign = "center";
      g.fillStyle = "#20795e";
      g.font = "800 22px Manrope,sans-serif";
      g.fillText("Crédito aprovado · R$ " + money(selfTotal), 384, 895);
    }
    texture.needsUpdate = true;
    last = state;
    return texture;
  };
}
