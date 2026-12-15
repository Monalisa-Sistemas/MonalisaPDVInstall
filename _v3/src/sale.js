import * as T from "three";

// One generated texture per checkout. Coordinates refer to the two 1366 × 768
// Flutter captures packaged with the demo. Keep the originals intact for replay.
export function beforeSale([before, after]) {
  const canvas = document.createElement("canvas");
  canvas.width = after.image.width;
  canvas.height = after.image.height;
  const ctx = canvas.getContext("2d");
  const sx = canvas.width / 1366;
  const sy = canvas.height / 768;
  ctx.scale(sx, sy);
  function copy(source, x, y, w, h, left = x) {
    ctx.drawImage(source, x * sx, y * sy, w * sx, h * sy, left, y, w, h);
  }

  // Keep the same session header, the adjusted bean and milk rows and the
  // R$ 1,00 surcharge. Restore the empty sixth row and original subtotal.
  ctx.drawImage(after.image, 0, 0, 1366, 768);
  copy(before.image, 17, 381, 922, 45);
  copy(before.image, 1248, 332, 89, 32);

  // The Monstruoso promotion starts at the scan, leaving only the R$ 2,00
  // bean discount before it. The remaining digits already match Flutter.
  ctx.fillStyle = "#fff";
  ctx.fillRect(1292, 373, 13, 24);
  ctx.fillStyle = "#00623e";
  ctx.font = "800 19px Manrope, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("2", 1299, 393);

  // 50,95 − 2,00 + 1,00 = 49,95. Reuse the captured 4 and 9 from 55,94
  // and the unchanged cents from 50,95 with the original digit spacing.
  copy(before.image, 1030, 593, 95, 34);
  copy(after.image, 1099, 593, 22, 34, 1032);
  copy(after.image, 1080, 593, 20, 34, 1053);

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = after.anisotropy;
  return texture;
}
