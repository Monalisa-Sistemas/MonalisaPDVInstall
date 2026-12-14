import { fitType } from "./type.js";
import { currency } from "./receipt.js";

// Coordinates are relative to the Flutter captures. Only the demo's variable fields are drawn here.
export function paymentScreen(image, mode, order, selected) {
  const c = document.createElement("canvas");
  c.width = image.naturalWidth;
  c.height = image.naturalHeight;
  const g = c.getContext("2d");
  g.drawImage(image, 0, 0);
  const total = currency(order.total);
  function text(value, x, y, w, h, size, background, ink) {
    g.fillStyle = background;
    g.fillRect(x, y, w, h);
    g.fillStyle = ink;
    fitType(g, value, size, w);
    g.textBaseline = "middle";
    g.fillText(value, x, y + h / 2);
  }
  if (mode) {
    g.scale(c.width / 430, c.height / 765);
    text(total, 21, 143, 230, 39, 32, "white", "#265bff");
    if (order.mask)
      text(
        "Total com ajustes simulados",
        22,
        183,
        215,
        19,
        9,
        "white",
        "#16735c",
      );
  } else {
    g.scale(c.width / 750, c.height / 422);
    // The original keyboard focus was on cash. Restore its neutral appearance.
    g.fillStyle = "white";
    g.fillRect(13, 261, 158, 52);
    g.strokeStyle = "#e0e8f0";
    g.lineWidth = 0.7;
    g.beginPath();
    g.roundRect(15, 263, 154, 48, 5);
    g.stroke();
    g.drawImage(
      image,
      (c.width * 19) / 750,
      (c.height * 274) / 422,
      (c.width * 66) / 750,
      (c.height * 24) / 422,
      19,
      274,
      66,
      24,
    );
    g.fillStyle = "#1a2e59";
    g.fillRect(512, 117, 231, 59);
    text("Falta receber", 524, 123, 90, 24, 8, "#1a2e59", "#fff");
    text(total, 650, 120, 89, 29, 19, "#1a2e59", "#fff");
    text("Total a pagar  " + total, 524, 155, 130, 16, 9, "#1a2e59", "#fff");
    text("Pago  R$ 0,00", 678, 155, 63, 16, 9, "#1a2e59", "#b5f3e1");
    g.fillStyle = "#51648c";
    g.fillRect(523, 151, 209, 0.6);
  }
  const [x, y, w, h] = mode ? [22, 354, 189, 108] : [15, 210, 154, 48];
  g.beginPath();
  g.roundRect(x, y, w, h, 5);
  g.fillStyle = selected ? "#235aff21" : "#235aff05";
  g.fill();
  g.strokeStyle = selected ? "#235aff" : "#93b0f8";
  g.lineWidth = selected ? 2 : 1;
  g.stroke();
  if (!selected) {
    // Cursor cue on the actual hit target, without covering its label.
    g.save();
    g.translate(x + w - (mode ? 40 : 25), y + h * 0.42);
    g.scale(mode ? 1.45 : 0.87, mode ? 1.45 : 0.87);
    g.fillStyle = "#205cf2";
    g.strokeStyle = "white";
    g.lineWidth = 1.5;
    const pointer = new Path2D(
      "M 0 0 L 0 22 L 6 17 L 11 27 L 16 24 L 11 15 L 20 14 Z",
    );
    g.fill(pointer);
    g.stroke(pointer);
    g.restore();
  }
  if (selected) {
    g.fillStyle = "#235aff";
    g.beginPath();
    g.arc(x + w - 15, y + 14, 9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#fff";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + w - 19, y + 14);
    g.lineTo(x + w - 16, y + 17);
    g.lineTo(x + w - 11, y + 11);
    g.stroke();
  }
  return c;
}

export const totals = [0, 2490, 4188, 5186, 5925, 6404, 6923, 7360, 8058, 9118];
export function cartCount(pos) {
  if (pos < 1.55) return 0;
  if (pos < 2.5) return 1;
  return Math.max(2, Math.min(9, 2 + Math.floor((pos - 3) * 7 + 0.5)));
}
export function cartScreen(image, count) {
  const c = document.createElement("canvas");
  c.width = image.naturalWidth;
  c.height = image.naturalHeight;
  const g = c.getContext("2d");
  g.drawImage(image, 0, 0);
  g.scale(c.width / 430, c.height / 765);
  g.fillStyle = "white";
  g.fillRect(11, 184.6 + count * 35.76, 406, 327 - count * 35.76);
  g.fillStyle = "#ecf6f3";
  g.fillRect(64, 142, 44, 15);
  g.font = "bold 6px Manrope, sans-serif";
  g.fillStyle = "#1d5345";
  g.fillText(count + " produtos", 68, 152);
  g.fillStyle = "#f7f9fc";
  g.fillRect(9, 706, 154, 17);
  g.fillRect(312, 726, 99, 34);
  g.fillStyle = "#245aff";
  fitType(g, currency(totals[count]), 22, 96, 800);
  g.textAlign = "right";
  g.fillText(currency(totals[count]), 389, 750);
  return c;
}
