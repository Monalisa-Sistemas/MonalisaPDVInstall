import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { texture } from "./parts.js";

// A single printed sheet and one draw per moving product. Unprinted surfaces
// sample an opaque white swatch and use the vertex color for their finish.
const labels = [
  ["Monalisa", "", "#d69d61", "#07413c"],
  ["ARROZ", "TIPO 1", "#13718b"],
  ["FEIJÃO", "CARIOCA", "#ab4330"],
  ["LEITE", "INTEGRAL", "#077886"],
  ["ÓLEO", "DE SOJA", "#fff2c8", "#19523d"],
  ["MASSA", "ESPAGUETE", "#b4482c"],
  ["PÃO", "INTEGRAL", "#285b41"],
];
function stock() {
  const map = texture(512, 1024, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 512, 1024);
    c.textAlign = "center";
    c.textBaseline = "middle";
    labels.forEach(([name, sub, bg, fg], i) => {
      c.save();
      c.translate(0, i * 128);
      c.fillStyle = bg;
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = fg || "#fff6df";
      if (i) {
        c.font = "bold 86px Arial";
        c.fillText(name, 256, 46);
        c.font = "bold 27px Arial";
        c.fillText(sub, 256, 102);
      } else {
        // The bag face has a much taller aspect than a label tile.
        c.scale(1, 128 / 348);
        c.font = "bold 82px Manrope, Arial";
        c.fillText(name, 256, 184);
        c.strokeStyle = fg;
        c.lineWidth = 5;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(166, 231);
        c.bezierCurveTo(220, 246, 286, 242, 356, 216);
        c.stroke();
        c.fillStyle = "#af7341";
        c.fillRect(0, 314, 512, 3);
        c.fillStyle = "#e4ac70";
        c.fillRect(0, 318, 512, 3);
      }
      c.restore();
    });
  });
  const material = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.76,
  });
  const parts = [];
  function put(g, color, x, y, z, label = -1) {
    if (g.index) g = g.toNonIndexed();
    g.translate(x, y, z);
    const uv = g.attributes.uv,
      a = new Float32Array(uv.count * 3),
      ink = new T.Color(color);
    for (let i = 0; i < uv.count; i++) {
      ink.toArray(a, i * 3);
      if (label < 0) uv.setXY(i, 0.5, 0.04);
      else
        uv.setXY(
          i,
          0.02 + 0.96 * uv.getX(i),
          1 - (label + 0.97 - 0.94 * uv.getY(i)) / 8,
        );
    }
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(parts), material);
    parts.length = 0;
    mesh.castShadow = true;
    return mesh;
  }
  function block(c, x, y, z, w, h, d, r = 0) {
    put(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  function tube(c, coords, r) {
    const path = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)));
    put(new T.TubeGeometry(path, 16, r, 7), c, 0, 0, 0);
  }
  function round(c, x, y, z, w, h, d) {
    put(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z);
  }
  function bottle(c, y, rt, rb, h) {
    put(new T.CylinderGeometry(rt, rb, h, 18), c, 0, y, 0);
  }
  // Print directly into the package front. Map a trimmed part of each atlas
  // tile onto the flat triangles, leaving the rounded edge colour intact.
  function print(i, y, z, w, h, surface = parts.at(-1)) {
    const { position, normal, color, uv } = surface.attributes;
    for (let a = 0; a < position.count; a += 3) {
      if (
        [a, a + 1, a + 2].some(
          (k) =>
            normal.getZ(k) < 0.999 || Math.abs(position.getZ(k) - z) > 0.001,
        )
      )
        continue;
      for (let k = a; k < a + 3; k++) {
        const u = position.getX(k) / w;
        const v = (position.getY(k) - y) / h;
        uv.setXY(k, 0.5 + 0.95 * u, 1 - (i + 0.5 - 0.94 * v) / 8);
        color.setXYZ(k, 1, 1, 1);
      }
    }
  }
  const kraft = 0xd69d61,
    crease = 0xb47945,
    milk = 0xfffae6;
  block(crease, 0, 0.008, 0, 0.594, 0.016, 0.534);
  for (const sign of [-1, 1]) {
    block(kraft, 0, 0.202, sign * 0.263, 0.594, 0.404, 0.009);
    if (sign === 1) print(0, 0.202, 0.2675, 0.594, 0.404);
    block(0xe8b47b, 0, 0.396, sign * 0.263, 0.595, 0.017, 0.012);
    block(crease, sign * 0.291, 0.2, 0, 0.01, 0.4, 0.526);
    for (const z of [-0.132, 0.132]) {
      put(
        new T.BoxGeometry(0.007, 0.385, 0.257).rotateY(
          -sign * Math.sign(z) * 0.06,
        ),
        0xc38954,
        sign * 0.296,
        0.205,
        z,
      );
    }
    // Braided kraft loops fold over the rim, outside the packing path.
    for (let k = 0; k < 2; k++) {
      const rail = [];
      for (let i = 0; i <= 28; i++) {
        const a = (i * Math.PI) / 28,
          phase = 14 * a + k * Math.PI;
        rail.push([
          (0.13 + 0.018 * Math.sin(a)) * Math.cos(a) + 0.004 * Math.cos(phase),
          0.367 - 0.084 * Math.sin(a) + 0.003 * Math.cos(phase),
          sign * (0.277 + 0.015 * Math.sin(a) + 0.004 * Math.sin(phase)),
        ]);
      }
      put(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(rail.map((p) => new T.Vector3(...p))),
          40,
          0.006,
          6,
        ),
        k ? 0x92502c : 0xae6838,
        0,
        0,
        0,
      );
    }
    for (const x of [-0.13, 0.13]) {
      block(crease, x, 0.366, sign * 0.269, 0.045, 0.055, 0.007, 0.003);
      round(0x583625, x, 0.366, sign * 0.273, 0.013, 0.013, 0.006);
    }
  }

  const bag = finish();
  const items = [];
  function slot(x, z) {
    items.push({ mesh: finish(), x, z });
  }
  function packet(i, c, h) {
    block(c, 0, h / 2 - 0.008, 0, 0.166, h - 0.016, 0.176, 0.028);
    block(milk, 0, h - 0.016, 0, 0.16, 0.032, 0.036, 0.006);
    // Three adjoining rings in the flat wall, with the original label height.
    const front = parts.at(-2);
    const { position, normal } = front.attributes;
    const hTop = h - 0.078,
      hBottom = h - 0.114;
    const patch = new T.PlaneGeometry(0.11, hTop - hBottom);
    patch.translate(0, (hTop + hBottom) * 0.5, 0.088);
    for (const [lo, hi] of [
      [0.028, hBottom],
      [hTop, h - 0.044],
    ]) {
      if (hi <= lo) continue;
      put(new T.PlaneGeometry(0.11, hi - lo), c, 0, (lo + hi) * 0.5, 0.088);
    }
    // Replace the coplanar centre, leaving the fillets from the rounded box.
    const keep = [];
    for (let a = 0; a < position.count; a += 3) {
      if ([a, a + 1, a + 2].every((k) => normal.getZ(k) > 0.999)) continue;
      keep.push(a, a + 1, a + 2);
    }
    front.setIndex(keep);
    parts[parts.indexOf(front)] = front.toNonIndexed();
    put(patch, 0xffffff, 0, 0, 0, i);
  }
  packet(1, 0x13718b, 0.694);
  slot(-0.183, -0.124);
  packet(2, 0xab4330, 0.513);
  slot(-0.183, 0.118);
  block(milk, 0, 0.273, 0, 0.165, 0.546, 0.17, 0.008);
  block(0x077886, 0, 0.493, 0, 0.168, 0.088, 0.173, 0.006);
  print(3, 0.493, 0.0865, 0.156, 0.076);
  bottle(milk, 0.56, 0.043, 0.043, 0.03);
  // The cap overlaps the neck vertically, so it needs a wider rim.
  bottle(0x118797, 0.578, 0.046, 0.046, 0.011);
  slot(0, 0.121);
  bottle(0xf5b136, 0.224, 0.077, 0.077, 0.448);
  bottle(0xffc342, 0.49, 0.036, 0.077, 0.084);
  bottle(0x26763c, 0.551, 0.041, 0.041, 0.038);
  bottle(0xfff2c8, 0.421, 0.078, 0.078, 0.058);
  const wrap = parts.at(-1).attributes;
  for (let a = 0; a < wrap.position.count; a += 3) {
    if (
      [a, a + 1, a + 2].some(
        (k) =>
          Math.abs(wrap.normal.getY(k)) > 0.01 || wrap.position.getZ(k) < 0.036,
      )
    )
      continue;
    for (let k = a; k < a + 3; k++) {
      const angle = Math.atan2(wrap.position.getX(k), wrap.position.getZ(k));
      wrap.uv.setXY(
        k,
        0.5 + angle * 0.45,
        1 - (4.5 - (wrap.position.getY(k) - 0.421) * 15) / 8,
      );
      wrap.color.setXYZ(k, 1, 1, 1);
    }
  }
  slot(0.186, 0.115);
  packet(5, 0xe7b24f, 0.735);
  slot(0.174, -0.125);
  // Fruit sits on its own lowest point, both on the scale and in the bag.
  for (const [x, z, fruit] of [
    [-0.187, -0.026, "banana"],
    [0, 0.119, "tomato"],
  ]) {
    if (fruit === "banana") {
      // Taper each fruit and stagger the bunch, keeping the base in the tray.
      for (const [dz, slope, shade] of [
        [-0.047, -0.49, 0xffbe22],
        [0.012, -0.18, 0xffd138],
        [0.067, 0.4, 0xfdd845],
      ]) {
        const path = new T.CatmullRomCurve3([
          new T.Vector3(-0.068, 0.368, dz),
          new T.Vector3(0.001, 0.382, dz),
          new T.Vector3(0.042, 0.428, dz),
          new T.Vector3(0.038, 0.509, dz),
          new T.Vector3(0.017, 0.54, dz),
        ]);
        const peel = new T.TubeGeometry(path, 14, 0.032, 8);
        const p = peel.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const t = Math.floor(i / 9) / 14,
            center = path.getPointAt(t);
          const v = new T.Vector3()
            .fromBufferAttribute(p, i)
            .lerp(center, 0.75 * Math.pow(2 * t - 1, 4));
          p.setXYZ(i, v.x + (v.y - 0.37) * slope, v.y, v.z);
        }
        peel.computeVertexNormals();
        put(peel, shade, 0, 0, 0);
        const tip = 0.017 + 0.17 * slope;
        tube(
          0x8b7831,
          [
            [tip, 0.54, dz],
            [tip - 0.009, 0.551, dz],
          ],
          0.0078,
        );
        round(0x85571e, -0.068, 0.368, dz, 0.006, 0.008, 0.007);
      }
    } else {
      for (const [y, dz, dx] of [
        [0.402, -0.055, 0.008],
        [0.402, 0.056, 0.016],
        [0.49, 0, -0.021],
      ]) {
        round(0xd4432c, dx, y, dz, 0.061, 0.055, 0.055);
        for (const a of [0, 1, 2])
          put(
            new T.SphereGeometry(1, 8, 5).scale(0.035, 0.009, 0.01).rotateY(a),
            0x36703c,
            dx,
            y + 0.054,
            dz,
          );
      }
    }
    slot(x, z);
    const geometry = items.at(-1).mesh.geometry;
    geometry.computeBoundingBox();
    geometry.translate(0, -geometry.boundingBox.min.y, 0);
    geometry.computeBoundingBox();
  }
  for (const y of [0, 0.24]) {
    bottle(milk, y + 0.116, 0.081, 0.059, 0.232);
    bottle(0xcc3661, y + 0.236, 0.084, 0.084, 0.008);
    bottle(0xd05874, y + 0.163, 0.078, 0.073, 0.078);
  }
  slot(0.188, 0.12);
  block(0xc17a39, 0, 0.286, 0, 0.169, 0.572, 0.186, 0.047);
  round(0xe8a85e, 0, 0.568, 0, 0.083, 0.074, 0.087);
  for (const a of [-0.038, 0, 0.038])
    put(
      new T.SphereGeometry(1, 12, 6).scale(0.009, 0.012, 0.051).rotateY(0.2),
      0xf5c387,
      a,
      0.638 - a * a * 6,
      0,
    );
  block(0x285b41, 0, 0.504, 0, 0.173, 0.092, 0.19, 0.008);
  print(6, 0.504, 0.095, 0.157, 0.076);
  // Reserve the middle of the rear row for the can during insertion.
  slot(0.198, -0.128);
  return { bag, items };
}

export function packing(root) {
  const { bag, items } = stock();
  const bags = [bag, bag.clone()];
  bags.forEach((b, i) => {
    b.position.set(1.11 + 0.64 * i, 1.24, 0.4);
    root.add(b);
  });
  for (const { mesh } of items) root.add(mesh);
  // The scene starts after line nine. All groceries already have a fixed slot.
  items.forEach(({ mesh, x, z }, i) =>
    mesh.position.set((i >= 5 ? 1.75 : 1.11) + x, 1.256, 0.4 + z),
  );
}
