import { combineParts } from "./graphics.js";
import { fitType } from "./type.js";
import * as T from "three";

// Cylindrical wrap, with the seam and illustrative barcode opposite the front.
let sharedLabel;
export function wrap() {
  if (sharedLabel) return sharedLabel;
  const label = document.createElement("canvas");
  label.width = 1024;
  label.height = 1024;
  const c = label.getContext("2d");
  c.scale(0.5, 0.5);
  let seed = 37;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blue = "#132458",
    gold = "#ffbc26",
    cream = "#fff3cb",
    orange = "#ff5823";
  // The wrap is drawn in physical proportions. The central third faces the shopper.
  c.scale(1, (2 * Math.PI * 0.235) / 0.954);
  const h = 1324;
  const paint = c.createLinearGradient(0, 0, 0, h);
  paint.addColorStop(0, "#1053b6");
  paint.addColorStop(0.55, "#14398b");
  paint.addColorStop(1, blue);
  c.fillStyle = paint;
  c.fillRect(0, 0, 2048, h);
  function shape(d, color, border = 0) {
    const path = new Path2D(d);
    c.fillStyle = color;
    c.fill(path);
    if (border) {
      c.lineWidth = border;
      c.strokeStyle = blue;
      c.stroke(path);
    }
  }
  function disk(x, y, r, color) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  c.lineJoin = "round";
  for (let side of [-1, 1]) {
    c.save();
    c.translate(1024, 0);
    c.scale(side, 1);
    shape(
      "M 140 670 L 630 0 H 922 L 466 420 L 740 355 L 147 983 L 415 524 Z",
      orange,
    );
    shape(
      "M 192 576 L 690 0 H 788 L 368 436 L 555 398 L 207 838 L 378 506 Z",
      gold,
    );
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 8; i++)
        disk(338 + j * 23, 810 + i * 23 - 12 * j, 2 + i * 0.9, "#48a4ee");
    shape(
      "M 0 1170 Q 396 1140 548 935 L 475 1086 L 775 930 L 620 1324 H 0 Z",
      orange,
    );
    c.restore();
  }
  c.save();
  c.translate(1024, 405);
  disk(0, 0, 281, gold);
  disk(0, 0, 261, orange);
  // A little electric cyclops with two horns, one fang and a lightning-shaped tuft.
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    shape("M 126 -95 Q 251 -148 258 -235 Q 306 -90 205 6 Z", cream, 16);
    c.restore();
  }
  shape(
    "M -230 45 Q -244 -120 -82 -161 L -119 -238 L -42 -221 L 26 -343 L 25 -229 L 112 -251 L 65 -158 Q 259 -125 231 80 Q 207 255 0 246 Q -222 250 -230 45 Z",
    "#21d3ca",
    18,
  );
  disk(0, -11, 138, blue);
  disk(0, -11, 119, cream);
  disk(16, -6, 76, blue);
  disk(-8, -36, 23, "white");
  disk(54, 7, 10, "#69f5eb");
  shape("M -144 117 Q 6 192 149 97 Q 98 221 0 215 Q -102 217 -144 117", blue);
  shape("M 53 149 L 99 132 L 85 183 Z", cream);
  for (const x of [-175, 175]) disk(x, 72, 21, orange);
  c.restore();
  function print(str, y, size, color, width = 686, stroke = 0) {
    c.save();
    c.translate(1024, y);
    c.transform(1, -0.07, -0.07, 1, 0, 0);
    c.textAlign = "center";
    fitType(c, str, size, width, 900, "Arial Black, Arial, sans-serif");
    if (stroke) {
      c.strokeStyle = blue;
      c.lineWidth = stroke;
      c.strokeText(str, 0, 0);
    }
    c.fillStyle = color;
    c.fillText(str, 0, 0);
    c.restore();
  }
  print("MONS", 837, 219, cream, 601, 23);
  print("TRUOSO", 982, 193, gold, 692, 21);
  print("E N E R G É T I C O", 1066, 55, cream, 477);
  print("CÍTRICO", 1223, 62, blue, 336);
  print("473 ml", 1280, 42, blue);
  c.fillStyle = cream;
  c.fillRect(76, 773, 293, 333);
  c.fillStyle = blue;
  for (let i = 96; i < 345; i += 7 + rand() * 6)
    c.fillRect(i, 791, 2 + rand() * 5, 295);
  c.fillStyle = cream;
  for (let i = 0; i < 30; i++)
    c.fillRect(1680, 383 + 18 * i, 217 + rand() * 87, 5);
  for (let i = 0; i < 10000; i++) {
    c.fillStyle = "rgba(255,255,255," + rand() * 0.11 + ")";
    c.fillRect(rand() * 2048, rand() * h, rand() * 5, rand() * 4);
  }
  const tex = new T.CanvasTexture(label);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  sharedLabel = tex;
  return tex;
}
const sides = 64;
let template;
export function can() {
  if (template) return template.clone();
  const body = new T.Group();
  const metal = new T.MeshStandardMaterial({
    metalness: 0.86,
    roughness: 0.28,
    color: 0xdde1e0,
  });
  const tab = new T.MeshStandardMaterial({
    metalness: 0.48,
    roughness: 0.27,
    color: 0xff7326,
  });
  const lacquer = new T.MeshStandardMaterial({
    metalness: 0.56,
    roughness: 0.39,
    color: 0x184a9f,
  });
  function add(geometry, material, y) {
    const part = new T.Mesh(geometry, material);
    body.add(part);
    part.position.y = y;
    return part;
  }
  const shell = add(
    new T.CylinderGeometry(0.235, 0.235, 0.954, sides, 1, true),
    new T.MeshStandardMaterial({
      map: wrap(),
      metalness: 0.17,
      roughness: 0.32,
    }),
    0.568,
  );
  shell.rotation.y = Math.PI;
  // Rolled aluminum base and tapered shoulder, with continuous normals.
  for (const profile of [
    [
      [0.18, 0.012],
      [0.196, 0.018],
      [0.202, 0.038],
      [0.23, 0.063],
      [0.235, 0.08],
      [0.235, 0.092],
    ],
    [
      [0.235, 1.044],
      [0.235, 1.052],
      [0.231, 1.069],
      [0.201, 1.114],
      [0.195, 1.13],
      [0.196, 1.146],
    ],
  ])
    add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        sides,
      ),
      lacquer,
      0,
    );
  add(new T.CylinderGeometry(0.198, 0.198, 0.018, sides), metal, 1.14);
  for (const [r, t, y] of [
    [0.19, 0.012, 0.012],
    [0.196, 0.011, 1.151],
    [0.169, 0.003, 1.15],
  ]) {
    add(
      new T.TorusGeometry(r, t, t < 0.005 ? 4 : 6, sides),
      metal,
      y,
    ).rotation.x = Math.PI / 2;
  }
  const lid = add(new T.TorusGeometry(0.056, 0.004, 5, 28), metal, 1.15);
  lid.rotation.x = Math.PI / 2;
  lid.position.z = 0.084;
  lid.scale.x = 1.38;
  const pull = add(new T.TorusGeometry(0.044, 0.016, 8, 30), tab, 1.167);
  pull.rotation.x = Math.PI / 2;
  pull.scale.y = 1.48;
  pull.position.z = -0.046;
  add(new T.CylinderGeometry(0.02, 0.02, 0.024, 24), metal, 1.165);
  const bridge = add(new T.BoxGeometry(0.09, 0.011, 0.04), tab, 1.168);
  bridge.position.z = -0.004;
  const recess = add(
    new T.CylinderGeometry(0.051, 0.051, 0.002, 24),
    new T.MeshStandardMaterial({
      color: 0x9fa7af,
      metalness: 0.75,
      roughness: 0.45,
    }),
    1.15,
  );
  recess.scale.x = 1.36;
  recess.position.z = 0.084;
  template = combineParts(body);
  return template.clone();
}
let shelf;
export function shelfCan() {
  if (!shelf) {
    const profile = [
      [0.19, 0],
      [0.216, 0.035],
      [0.235, 0.08],
      [0.235, 1.045],
      [0.226, 1.077],
      [0.196, 1.124],
    ];
    const shape = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      32,
    );
    for (let i = 0; i < shape.attributes.uv.count; i++)
      shape.attributes.uv.setY(
        i,
        Math.min(
          1,
          Math.max(0, (shape.attributes.position.getY(i) - 0.086) / 0.96),
        ),
      );
    shape.rotateY(Math.PI);
    const paint = new T.MeshStandardMaterial({
      map: wrap(),
      metalness: 0.12,
      roughness: 0.4,
    });
    shelf = new T.Mesh(shape, paint);
    const lid = new T.Mesh(
      new T.CylinderGeometry(0.202, 0.202, 0.033, 32),
      new T.MeshStandardMaterial({
        color: 0xc6cbd0,
        metalness: 0.67,
        roughness: 0.33,
      }),
    );
    lid.position.y = 1.134;
    shelf.add(lid);
  }
  return shelf.clone();
}
