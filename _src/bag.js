import { combineParts } from "./graphics.js";
import { fitType } from "./type.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Vertex colours allow the parts of each animated item to share one draw.
const paperStock = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.77,
  side: T.DoubleSide,
});

// Five packed items in an open kraft bag. Local coordinates start on the counter.
export function shoppingBag(fresh = false) {
  const bag = new T.Group();

  let item = 0;
  function add(shape, color, x, y, z) {
    const rgb = new T.Color(color);
    const colors = new Float32Array(shape.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    const m = new T.Mesh(shape, paperStock);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.userData.item = item;
    bag.add(m);
    return m;
  }
  const box = (w, h, d, c, x, y, z, r = 0.008) =>
    add(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z);
  function print(word, x, y, z, w, h, ink) {
    const surface = document.createElement("canvas");
    surface.width = 512;
    surface.height = Math.round((surface.width * h) / w);
    const ctx = surface.getContext("2d");
    fitType(ctx, word, surface.height * 0.74, 486, 800);
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    ctx.fillText(word, 256, surface.height * 0.5);
    if (word === "Monalisa") {
      ctx.lineWidth = 4;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.moveTo(110, surface.height * 0.76);
      ctx.quadraticCurveTo(
        256,
        surface.height * 1.05,
        402,
        surface.height * 0.76,
      );
      ctx.stroke();
    }
    const map = new T.CanvasTexture(surface);
    map.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    m.position.set(x, y, z);
    m.userData.item = item;
    bag.add(m);
  }
  const kraft = 0xbd8045;
  for (let sign of [-1, 1]) {
    box(1.3, 1.03, 0.024, kraft, 0, 0.52, 0.407 * sign);
    box(1.31, 0.065, 0.03, 0xdca264, 0, 1, 0.41 * sign);
    box(0.02, 1.02, 0.8, 0x986033, 0.64 * sign, 0.52, 0);
    const pts = [
      [-0.36, 0.96],
      [-0.34, 1.35],
      [-0.18, 1.63],
      [0.18, 1.63],
      [0.34, 1.35],
      [0.36, 0.96],
    ];
    const arc = new T.CatmullRomCurve3(
      pts.map(([x, y]) => new T.Vector3(x, y, sign * (0.427 + 0.04 * (y - 1)))),
    );
    add(new T.TubeGeometry(arc, 25, 0.022, 7, false), 0x734424, 0, 0, 0);
  }
  for (const side of [-1, 1]) {
    add(
      new T.CylinderGeometry(0.046, 0.046, 0.01, 14),
      0x734424,
      side * 0.36,
      0.956,
      0.427,
    ).rotation.x = Math.PI / 2;
    box(0.012, 0.85, 0.012, 0x986033, side * 0.585, 0.516, 0.419);
  }
  box(1.29, 0.078, 0.015, 0x986033, 0, 0.06, 0.417);
  print("Monalisa", 0, 0.55, 0.425, 1.03, 0.4, "#163f32");
  box(1.22, 0.03, 0.78, kraft, 0, 0.025, 0);
  if (fresh) {
    item = 6;
    for (let i = 0; i < 3; i++) {
      const fruit = add(
        new T.TorusGeometry(0.176, 0.062, 7, 14, 2.4),
        0xf4ca42,
        -0.385,
        1.176,
        0.13 - i * 0.135,
      );
      fruit.rotation.z = 3.68;
    }
    item = 7;
    for (const z of [-0.16, 0.15])
      add(new T.SphereGeometry(0.15, 14, 10), 0xd9462b, 0.01, 1.019, z);
    item = 8;
    for (const z of [-0.17, 0.16]) {
      add(
        new T.CylinderGeometry(0.14, 0.107, 0.31, 14),
        0xf2e6bf,
        0.43,
        1.083,
        z,
      );
      add(
        new T.CylinderGeometry(0.151, 0.151, 0.035, 14),
        0xb9345c,
        0.43,
        1.246,
        z,
      );
    }
    item = 9;
    box(0.37, 0.65, 0.25, 0xbb7437, 0.01, 1.3, -0.16, 0.12);
    box(0.41, 0.16, 0.27, 0x417960, 0.01, 1.36, -0.16);
    print("PÃO", 0.01, 1.36, -0.02, 0.32, 0.12, "white");
    return combineParts(bag);
  }
  // Rice and beans in soft bags, pasta in a long carton.
  for (const [name, x, z, y, c] of [
    ["ARROZ", -0.4, -0.18, 1.48, 0x327081],
    ["FEIJÃO", -0.4, 0.2, 1.24, 0xad4630],
    ["MASSA", 0.4, -0.19, 1.59, 0xde932e],
  ]) {
    item = name === "ARROZ" ? 1 : name === "FEIJÃO" ? 2 : 5;
    box(0.39, 0.71, 0.335, c, x, y - 0.35, z, 0.055);
    box(0.37, 0.05, 0.29, 0xffedcd, x, y, z);
    print(name, x, y - 0.108, z + 0.169, 0.31, 0.105, "white");
  }
  item = 3;
  box(0.34, 0.76, 0.33, 0xfff0da, 0.013, 0.99, 0.193);
  box(0.34, 0.16, 0.335, 0x288b95, 0.013, 1.22, 0.194);
  print("LEITE", 0.013, 1.22, 0.364, 0.28, 0.11, "white");
  box(0.32, 0.1, 0.25, 0x298b95, 0.013, 1.4, 0.193);
  add(
    new T.CylinderGeometry(0.068, 0.068, 0.065, 16),
    0xfcfcf1,
    0.013,
    1.47,
    0.193,
  );
  item = 4;
  // Ribbed oil bottle and cap.
  const shape = [
    [0, 0.88],
    [0.153, 0.88],
    [0.153, 1.29],
    [0.145, 1.36],
    [0.065, 1.45],
    [0.065, 1.51],
    [0, 1.51],
  ];
  add(
    new T.LatheGeometry(
      shape.map((p) => new T.Vector2(...p)),
      18,
    ),
    0xf0ac27,
    0.428,
    0,
    0.18,
  );
  add(
    new T.CylinderGeometry(0.08, 0.08, 0.083, 20),
    0x387447,
    0.428,
    1.53,
    0.18,
  );
  add(
    new T.CylinderGeometry(0.155, 0.155, 0.17, 20),
    0xe2da89,
    0.428,
    1.17,
    0.18,
  );
  print("ÓLEO", 0.428, 1.17, 0.339, 0.215, 0.1, "#194b35");
  return combineParts(bag);
}

export function fillBag(bag, progress) {
  for (const part of bag.children) {
    if (!part.userData.item) continue;
    const item = part.userData.item;
    const t = T.MathUtils.smoothstep(progress, item - 1, item);
    part.visible = t > 0;
    part.userData.rest ??= part.position.y;
    part.position.y = part.userData.rest - 0.55 * (1 - t);
  }
}

// Keep the entire footprint on the 1.10 x 0.83 metal platform as each bag opens.
export function trayBags(first, second, progress = 9) {
  const open = T.MathUtils.smoothstep(progress, 0, 0.37);
  const split = T.MathUtils.smoothstep(progress, 4.62, 5.35);
  const size = 0.58 - 0.19 * split;
  first.rotation.y = 0;
  first.visible = open > 0;
  first.position.set(1.43 - 0.27 * split, 1.24, 0.4);
  first.scale.set(size, size * open, size);
  const unfold = T.MathUtils.smoothstep(split, 0.6, 1);
  second.visible = unfold > 0;
  second.position.set(1.7, 1.24, 0.4);
  second.scale.set(0.39 * unfold, 0.39 * unfold, 0.39);
  fillBag(first, progress);
  fillBag(second, progress);
}
