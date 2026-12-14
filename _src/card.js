import * as T from "three";

function texture(c) {
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function cardArt() {
  const c = document.createElement("canvas");
  c.width = 1104;
  c.height = 720;
  const g = c.getContext("2d");
  const paint = g.createLinearGradient(0, 0, c.width, c.height);
  paint.addColorStop(0, "#ff914b");
  paint.addColorStop(0.58, "#ff6724");
  paint.addColorStop(1, "#e34711");
  g.fillStyle = paint;
  g.fillRect(0, 0, c.width, c.height);
  // Fine engraved curves are baked into the card, not separate meshes.
  g.lineWidth = 3;
  for (let i = 0; i < 30; i++) {
    g.beginPath();
    g.moveTo(275 + i * 18, 740);
    g.bezierCurveTo(780 + i * 8, 451, 421 + i * 24, 105, 1140, 212 + i * 14);
    g.strokeStyle = i % 5 === 0 ? "#ffdd9b85" : "#fff1c741";
    g.stroke();
  }
  g.fillStyle = "#fff1c7";
  g.font = "800 31px Manrope,sans-serif";
  g.fillText("D E M O", 887, 630);
  const ink = "#321a12";
  g.fillStyle = ink;
  g.font = "800 75px Manrope,sans-serif";
  g.fillText("Monalisa", 72, 132);
  g.font = "600 54px Manrope,sans-serif";
  g.fillText("••••   0128", 72, 631);
  g.lineCap = "round";
  g.lineWidth = 12;
  g.strokeStyle = ink;
  for (const radius of [45, 76, 107, 138]) {
    g.beginPath();
    g.arc(867, 119, radius, -0.55, 0.55);
    g.stroke();
  }
  g.translate(77, 268);
  const gold = g.createLinearGradient(0, 0, 198, 159);
  for (const [stop, color] of [
    [0, "#be863c"],
    [0.3, "#ffe6a0"],
    [0.56, "#dbab57"],
    [0.82, "#fff0b4"],
    [1, "#c69141"],
  ])
    gold.addColorStop(stop, color);
  g.fillStyle = gold;
  g.strokeStyle = "#855423";
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(0, 0, 198, 159, 24);
  g.fill();
  g.stroke();
  g.strokeStyle = "#885b2d";
  g.lineWidth = 3;
  g.stroke(
    new Path2D(
      "M 49 0 L 75 30 H 123 L 149 0 M 49 159 L 75 129 H 123 L 149 159 M 75 30 V 129 M 123 30 V 129 M 0 52 H 75 M 123 52 H 198 M 0 106 H 75 M 123 106 H 198",
    ),
  );
  return texture(c);
}
