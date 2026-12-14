import { aislePanels } from "./aisle.js";
import { customers, aisleShopper } from "./people.js";
import { can as drink } from "./can.js";
import { receipt as printSlip, sale } from "./receipt.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { shoppingBag, trayBags } from "./bag.js";
import { kiosk } from "./kiosk.js";

const v = (x, y, z) => new T.Vector3(x, y, z);
const COLORS = {
  pine: 0x114c43,
  green: 0x259f72,
  black: 0x182421,
  plaster: 0xf3e8d2,
  metal: 0x6f8d86,
  warm: 0xc89a58,
  pale: 0xf9d5a2,
  glow: 0x6fffb2,
};
const C = COLORS;
const BOX = new T.BoxGeometry(1, 1, 1);
const ROUND = new RoundedBoxGeometry(1, 1, 1, 2, 0.083);
const CAN = new T.CylinderGeometry(0.5, 0.5, 1, 8);
const STOCK_AT = v(-7.4, 0, -4.88);
const OFFICE_AT = v(7.5, 0, -4.5);

function label(
  words,
  width,
  x,
  y,
  z,
  color = "#f7e9d2",
  subtitle = "",
  ratio = 4,
) {
  const surface = document.createElement("canvas");
  surface.width = 768;
  // Match the texture to the physical sign, then fit type without squeezing glyphs.
  surface.height = Math.round(surface.width / ratio);
  const ctx = surface.getContext("2d");
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  function line(text, center, weight, maxHeight) {
    const font = (size) =>
      weight + " " + size + "px Manrope, system-ui, sans-serif";
    ctx.font = font(100);
    const size = Math.min(
      maxHeight * surface.height,
      (100 * surface.width * 0.94) / ctx.measureText(text).width,
    );
    ctx.font = font(size);
    const m = ctx.measureText(text);
    ctx.fillText(
      text,
      surface.width / 2,
      center * surface.height +
        (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    );
  }
  line(words, subtitle ? 0.36 : 0.5, 750, subtitle ? 0.49 : 0.78);
  if (subtitle) line(subtitle, 0.785, 650, 0.175);
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const sign = new T.Mesh(
    new T.PlaneGeometry(width, width / ratio),
    new T.MeshBasicMaterial({
      map,
      toneMapped: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  sign.position.set(x, y, z);
  return sign;
}

const staticParts = new WeakSet();
function put(
  group,
  color,
  size,
  position,
  { geometry = BOX, material, shadow = true } = {},
) {
  const mesh = new T.Mesh(
    geometry,
    material ?? new T.MeshStandardMaterial({ color, roughness: 0.64 }),
  );
  mesh.scale.set(...size);
  mesh.position.set(...position);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  if (!material && shadow && (geometry === BOX || geometry === ROUND))
    staticParts.add(mesh);
  group.add(mesh);
  return mesh;
}

function fixtures(scene, roughness = 0.6) {
  const batches = new Map();
  const transform = new T.Object3D();
  function instance(geometry, color, size, x, y, z, yaw = 0) {
    if (!batches.has(geometry)) batches.set(geometry, []);
    transform.position.set(x, y, z);
    transform.scale.set(...size);
    transform.rotation.y = yaw;
    transform.updateMatrix();
    batches.get(geometry).push([transform.matrix.clone(), new T.Color(color)]);
  }
  function finish() {
    for (const [geometry, list] of batches) {
      const mesh = new T.InstancedMesh(
        geometry,
        new T.MeshStandardMaterial({ roughness }),
        list.length,
      );
      list.forEach(([matrix, color], index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, color);
      });
      mesh.castShadow = geometry !== CAN;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
  return { instance, finish };
}

// Only direct, fixed furniture. Leave moving doors, signs and displays independent.
function batchFurniture(parent) {
  const { instance, finish } = fixtures(parent, 0.64);
  for (const part of [...parent.children]) {
    if (!staticParts.has(part)) continue;
    instance(
      part.geometry,
      part.material.color,
      part.scale.toArray(),
      ...part.position.toArray(),
      part.rotation.y,
    );
    parent.remove(part);
  }
  finish();
}

// Each leaf uses the same low-poly blade in every planter.
const fruit = new T.SphereGeometry(0.5, 6, 4);
const blade = new T.SphereGeometry(0.5, 6, 4).scale(1, 1, 0.22).rotateX(0.55);
function plant(add, x, y, z, k) {
  add(CAN, 0xc8683d, [0.46 * k, 0.38 * k, 0.46 * k], x, y + 0.19 * k, z);
  add(CAN, 0xe9925a, [0.5 * k, 0.072 * k, 0.5 * k], x, y + 0.349 * k, z);
  add(CAN, 0x50372c, [0.435 * k, 0.02 * k, 0.435 * k], x, y + 0.385 * k, z);
  for (let j = 0; j < 13; j++) {
    const yaw = j * 2.4,
      t = j / 13;
    const h = (0.88 - 0.48 * t) * k;
    const r = (0.04 + 0.15 * t) * k;
    add(
      blade,
      [0x43885b, 0x265542, 0x67a952][j % 3],
      [0.194 * k, h, h * 0.87],
      x + Math.sin(yaw) * r,
      y + 0.36 * k + h * 0.4,
      z + Math.cos(yaw) * r,
      yaw,
    );
  }
}
function architecture(scene) {
  const door = new T.Group();
  const facade = new T.Group();
  scene.add(door, facade);

  put(scene, C.black, [13.6, 0.26, 11.0], [0, 0.11, 0], { geometry: ROUND });
  put(scene, 0xcac9b3, [13.35, 0.08, 10.76], [0, 0.265, 0], {
    geometry: ROUND,
  });
  put(scene, 0xf2e4c9, [12.35, 0.08, 8.9], [0, 0.32, -0.4]);
  put(scene, C.pine, [12.48, 0.051, 0.11], [0, 0.365, 4.05]);
  put(scene, 0xbcc2ad, [12.9, 0.04, 1.04], [0, 0.305, 4.69]);
  put(scene, C.plaster, [12.36, 0.1, 1.26], [0, 0.35, 5.01]);
  put(scene, 0x254c46, [2.63, 0.037, 0.53], [0, 0.384, 4.9], {
    geometry: ROUND,
  });
  const { instance, finish } = fixtures(scene);
  for (let row = 0; row < 15; row++) {
    for (let col = 0; col < 20; col++) {
      instance(
        BOX,
        (row + col) % 2 ? 0xf3e8d1 : 0xe6dac1,
        [0.604, 0.014, 0.573],
        -5.83 + col * 0.613,
        0.365,
        -4.18 + row * 0.584,
      );
    }
  }

  put(scene, 0xb6c1ad, [12.44, 2.96, 0.2], [0, 1.82, -4.89]);
  put(scene, C.pine, [12.56, 0.19, 0.23], [0, 3.36, -4.89]);
  put(scene, 0xa5b9a6, [0.2, 2.96, 8.56], [-6.21, 1.82, -0.53]);
  put(scene, C.pine, [0.21, 0.16, 8.57], [-6.21, 3.37, -0.53]);
  put(scene, C.pine, [0.15, 0.44, 8.76], [6.18, 0.56, -0.36]);
  put(scene, 0xe9b46b, [12.32, 0.17, 0.07], [0, 2.52, -4.76]);
  put(scene, 0x578475, [0.07, 0.16, 8.57], [-6.07, 2.52, -0.53]);
  for (let i = 0; i < 26; i++) {
    instance(
      BOX,
      0x6b897c,
      [0.018, 0.62, 0.017],
      -6.096,
      2.96,
      -4.46 + i * 0.303,
    );
  }

  const outdoor = fixtures(facade);
  // Wood fins, pavement joints and two planters frame the entrance.
  for (const side of [-1, 1]) {
    plant(outdoor.instance, side * 5.42, 0.403, 4.92, 1.26);
    for (let j = 0; j < 5; j++) {
      instance(
        BOX,
        0xafb09b,
        [0.014, 0.005, 1.21],
        side * (1.51 + j * 0.95),
        0.402,
        5,
      );
      put(
        facade,
        j % 2 ? 0xc08b51 : 0xe4ae68,
        [0.097, 2.52, 0.1],
        [side * (5.47 + j * 0.139), 1.68, 4.12],
      );
    }
    for (let j = 0; j < 14; j++)
      put(
        facade,
        0x347562,
        [0.053, 0.48, 0.029],
        [side * (2.05 + j * 0.266), 3.43, 4.25],
      );
    put(facade, 0xffb13e, [0.49, 0.045, 0.035], [side * 1.63, 3.446, 4.26]);
    put(facade, 0xf3d28b, [0.68, 0.059, 0.34], [side * 3.47, 2.92, 4.08]);
  }
  for (let j = 0; j < 6; j++)
    instance(BOX, 0x4a7868, [2.38, 0.006, 0.022], 0, 0.404, 4.73 + j * 0.069);

  // A removable face reveals the same shop during the close camera chapters.
  put(facade, C.pine, [12.5, 0.87, 0.47], [0, 3.37, 4.01], { geometry: ROUND });
  put(facade, 0x83eab1, [12.12, 0.043, 0.067], [0, 3.046, 4.27], {
    geometry: ROUND,
  });
  put(facade, C.black, [12.8, 0.1, 0.83], [0, 3.88, 4.18], { geometry: ROUND });
  facade.add(
    label("Monalisa", 4.05, 0, 3.45, 4.254, "#fff4dc", "M E R C A D O", 4.9),
  );
  const window = new T.MeshPhysicalMaterial({
    color: 0xafeddf,
    transparent: true,
    opacity: 0.24,
    roughness: 0.3,
    metalness: 0.15,
    depthWrite: false,
  });
  for (const x of [-5.88, -3.18, -1.42, 1.42, 3.18, 5.88]) {
    put(facade, C.pine, [0.11, 2.63, 0.19], [x, 1.68, 4.0], {
      geometry: ROUND,
    });
  }
  for (const x of [-4.53, -2.3, 2.3, 4.53]) {
    const width = Math.abs(x) < 4 ? 1.7 : 2.64;
    put(facade, 0, [width, 2.57, 0.025], [x, 1.68, 4.0], {
      material: window,
      shadow: false,
    });
    put(facade, C.pine, [width, 0.1, 0.15], [x, 0.48, 4.01], {
      geometry: ROUND,
    });
    put(facade, 0xaacead, [width, 0.025, 0.018], [x, 1.55, 4.03]);
  }
  facade.add(door);
  const fronts = [-1, 1].map((side) => {
    const leaf = new T.Group();
    const x = side * 0.67;
    leaf.position.set(x, 0, 4.035);
    put(leaf, 0, [1.32, 2.47, 0.023], [0, 1.66, 0], {
      material: window,
      shadow: false,
    });
    for (const edge of [-1, 1]) {
      put(leaf, C.black, [0.045, 2.5, 0.08], [edge * 0.645, 1.66, 0]);
      put(leaf, C.black, [1.33, 0.05, 0.08], [0, 1.66 + edge * 1.23, 0]);
    }
    put(leaf, C.metal, [0.043, 0.41, 0.08], [-side * 0.48, 1.49, 0.06], {
      geometry: ROUND,
    });
    door.add(leaf);
    return leaf;
  });
  finish();
  outdoor.finish();
  [facade, ...fronts].forEach(batchFurniture);
  return { facade, fronts };
}

function merchandise(scene) {
  const { instance: add, finish } = fixtures(scene);
  const palettes = [
    [0x28a470, 0xe7ce63, 0xe36547, 0x41474f, 0xf9dd8c, 0x427e92],
    [0x4b8bc4, 0x4cae87, 0xe69248, 0xc35248, 0xefe2aa, 0x274947],
    [0xe5ac58, 0xdd754e, 0x447e6d, 0x4a4a64, 0xc8a46d, 0x7ea066],
  ];
  const panels = [];
  for (const [aisle, x, z, length] of [
    [0, -4.33, 1.22, 3.82],
    [1, -2.43, 0.94, 4.33],
    [2, -0.54, -0.26, 3.45],
  ]) {
    const colors = palettes[aisle];
    put(scene, C.pine, [0.83, 0.14, length + 0.12], [x, 0.44, z], {
      geometry: ROUND,
    });
    put(scene, 0x51756a, [0.054, 1.64, length], [x, 1.26, z]);
    for (const end of [-1, 1]) {
      put(
        scene,
        C.pine,
        [0.63, 1.76, 0.13],
        [x, 1.29, z + end * (length / 2)],
        { geometry: ROUND },
      );
    }
    for (let level = 0; level < 3; level++) {
      const y = 0.59 + level * 0.53;
      put(scene, C.plaster, [0.78, 0.07, length], [x, y, z], {
        geometry: ROUND,
      });
      for (const side of [-1, 1]) {
        add(
          BOX,
          0x117862,
          [0.022, 0.055, length],
          x + side * 0.395,
          y + 0.01,
          z,
        );
        const count = Math.floor(length / 0.18) - 2;
        for (let index = 0; index < count; index++) {
          if ((index * 11 + level * 5 + aisle) % 19 === 0) continue;
          const pp = z - length / 2 + 0.25 + index * 0.179;
          const type = (index + level + aisle) % 5;
          const color =
            colors[(Math.floor(index / 3) + level * 2 + aisle) % colors.length];
          const height = type < 2 ? 0.24 : 0.3 + type * 0.027;
          const xp = x + side * 0.23;
          if (type === 4) {
            add(CAN, color, [0.131, 0.31, 0.131], xp, y + 0.19, pp);
            add(CAN, 0xe6ce8a, [0.076, 0.085, 0.076], xp, y + 0.372, pp);
            add(CAN, C.pine, [0.085, 0.04, 0.085], xp, y + 0.414, pp);
            add(CAN, 0xffe7ad, [0.134, 0.092, 0.134], xp, y + 0.181, pp);
          } else if (type < 2) {
            add(
              CAN,
              color,
              [0.137, height, 0.137],
              xp,
              y + 0.035 + height / 2,
              pp,
            );
            add(
              CAN,
              0xd4dcd2,
              [0.142, 0.017, 0.142],
              xp,
              y + height + 0.038,
              pp,
            );
            add(CAN, 0xeee2ae, [0.139, 0.044, 0.139], xp, y + 0.1, pp);
          } else {
            add(
              BOX,
              color,
              [0.223, height, 0.132],
              xp,
              y + 0.035 + height / 2,
              pp,
            );
            add(
              BOX,
              0xf3dfab,
              [0.024, 0.07, 0.105],
              xp + side * 0.108,
              y + 0.13,
              pp,
            );
            add(
              BOX,
              0x3f5046,
              [0.028, 0.022, 0.061],
              xp + side * 0.109,
              y + 0.089,
              pp,
            );
          }
          if (index % 3 === 0) {
            add(
              BOX,
              0x344039,
              [0.009, 0.012, 0.071],
              x + side * 0.423,
              y + 0.007,
              pp,
            );
            add(
              BOX,
              0xffb52b,
              [0.024, 0.046, 0.038],
              x + side * 0.413,
              y + 0.006,
              pp - 0.065,
            );
            add(
              BOX,
              0xf3ecd5,
              [0.023, 0.044, 0.106],
              x + side * 0.408,
              y + 0.006,
              pp,
            );
          }
        }
      }
    }
    panels.push([x, z + length / 2 + 0.072]);
  }
  aislePanels(scene, panels);

  // A produce stand fills the rear corner while the main aisle stays open.
  for (let bay = 0; bay < 3; bay++) {
    const x = 1.72 + 1.42 * bay;
    add(BOX, C.pine, [1.38, 0.64, 1.02], x, 0.695, -4.16);
    for (let row = 0; row < 2; row++) {
      const z = -3.91 - row * 0.49,
        y = 1.06 + row * 0.22;
      add(
        BOX,
        0xb77841,
        [1.34, 0.165 + row * 0.22, 0.47],
        x,
        1.03 + row * 0.11,
        z,
      );
      for (const side of [-1, 1])
        add(BOX, 0xe3ae68, [1.34, 0.135, 0.03], x, y + 0.087, z + 0.221 * side);
      for (let j = 0; j < 14; j++) {
        const color = [
          0xde5131, 0xf4ad25, 0x99c649, 0xd83b32, 0x79ac43, 0xff8937,
        ][bay * 2 + row];
        add(
          fruit,
          color,
          [0.174, 0.173, 0.17],
          x - 0.54 + 0.178 * (j % 7),
          y + 0.142,
          z + (j < 7 ? -0.087 : 0.087),
        );
      }
    }
  }
  for (const x of [-4.95, -3.36, -1.77, -0.18]) {
    put(scene, C.pine, [1.53, 2.21, 0.55], [x, 1.48, -4.39], {
      geometry: ROUND,
    });
    put(scene, 0xdfecdd, [1.38, 1.62, 0.065], [x, 1.47, -4.1], {
      geometry: ROUND,
    });
    for (let shelf = 0; shelf < 4; shelf++) {
      const y = 0.8 + shelf * 0.385;
      add(BOX, 0x8abca6, [1.39, 0.049, 0.255], x, y, -3.96);
      for (let pack = 0; pack < 8; pack++) {
        const color = palettes[shelf % 3][(pack + shelf) % 6];
        add(
          CAN,
          color,
          [0.105, 0.248, 0.105],
          x - 0.62 + pack * 0.172,
          y + 0.145,
          -3.925,
        );
        add(
          CAN,
          0xe6eee2,
          [0.108, 0.016, 0.108],
          x - 0.62 + pack * 0.172,
          y + 0.27,
          -3.925,
        );
      }
    }
    add(BOX, 0xbafce6, [1.33, 0.035, 0.04], x, 2.31, -3.86);
    add(BOX, 0x1c3934, [0.021, 1.54, 0.034], x, 1.52, -3.815);
    for (let j = 0; j < 12; j++)
      add(
        BOX,
        C.black,
        [0.065, 0.08, 0.02],
        x - 0.559 + j * 0.1,
        0.591,
        -4.101,
      );
    add(BOX, C.metal, [0.027, 0.32, 0.045], x + 0.67, 1.5, -3.83);
  }
  scene.add(
    label("REFRIGERADOS", 2.42, -1.53, 2.93, -4.77, "#23483e", "", 6.5),
  );
  finish();
}

function roomBase(room, { x, z, width, depth, color, trim, title }) {
  const back = z - depth / 2 + 0.12;
  const left = x - width / 2 + 0.12;
  const front = z + depth / 2;
  put(room, C.black, [width + 0.23, 0.28, depth + 0.23], [x, 0.15, z], {
    geometry: ROUND,
  });
  put(room, color, [width, 0.09, depth], [x, 0.33, z], { geometry: ROUND });
  put(room, color, [width, 3.25, 0.18], [x, 1.975, back]);
  put(room, color, [0.18, 2.98, depth - 0.36], [left, 1.84, z - 0.1]);
  put(room, trim, [width, 0.09, 0.22], [x, 3.62, back], { geometry: ROUND });
  put(room, trim, [0.23, 0.09, depth - 0.34], [left, 3.34, z - 0.1], {
    geometry: ROUND,
  });
  put(room, trim, [0.055, 0.055, depth - 0.38], [left + 0.12, 0.43, z - 0.1]);
  put(room, trim, [width * 0.54, 0.31, 0.04], [x, 0.23, front + 0.108], {
    geometry: ROUND,
  });
  room.add(label(title, 2.19, x, 0.24, front + 0.132, "#fff4dc", "", 8.2));
}

function stockRoom(scene) {
  const { instance: add, finish } = fixtures(scene);
  roomBase(scene, {
    x: -3.21,
    z: -3.48,
    width: 5.91,
    depth: 3.88,
    color: 0xd5c3a2,
    trim: 0x995628,
    title: "ESTOQUE",
  });
  put(scene, 0x96ac99, [5.52, 0.036, 3.42], [-3.21, 0.385, -3.48]);
  put(scene, 0xb67937, [5.52, 0.032, 0.075], [-3.21, 0.412, -1.92]);
  put(scene, 0x9d5d33, [2.85, 0.37, 0.055], [-3.2, 3.235, -5.18], {
    geometry: ROUND,
  });
  scene.add(label("ESTOQUE", 1.75, -3.2, 3.245, -5.147, "#fff4dc", "", 6));
  for (const [i, x] of [
    [0, -4.65],
    [1, -2.52],
  ]) {
    for (const side of [-1, 1]) {
      for (const z of [-4.49, -3.3])
        add(BOX, C.pine, [0.09, 2.53, 0.1], x + side * 0.987, 1.69, z);
    }
    for (let row = 0; row < 3; row++) {
      const y = 0.58 + row * 0.7;
      add(BOX, 0xe37942, [1.99, 0.1, 1.23], x, y, -3.9);
      for (const side of [-1, 1]) {
        add(BOX, 0xdfad60, [0.104, 0.119, 0.026], x + side * 0.98, y, -3.234);
        add(BOX, 0x73533e, [0.036, 0.036, 0.012], x + side * 0.98, y, -3.215);
        for (let j = 0; j < 4; j++)
          add(
            BOX,
            0x192d27,
            [0.021, 0.048, 0.009],
            x + side * 0.987,
            y + 0.15 + j * 0.139,
            -3.249,
          );
      }
      for (let col = 0; col < 3; col++) {
        const w = 0.49 + ((row + col) % 2) * 0.05;
        const h = 0.37 + ((i + col) % 3) * 0.055;
        const xx = x - 0.61 + col * 0.61;
        add(
          BOX,
          0xbb8450 + (row + col) * 0x040401,
          [w, h, 0.8],
          xx,
          y + 0.05 + h / 2,
          -3.92,
        );
        add(BOX, 0xefc888, [0.079, 0.015, 0.81], xx, y + 0.051 + h, -3.92);
        add(BOX, 0xf5ecde, [0.19, 0.09, 0.012], xx + 0.05, y + 0.22, -3.513);
        // Fold the seal down over the carton, with a small routing label.
        add(BOX, 0xedd093, [0.079, 0.115, 0.009], xx, y + h - 0.004, -3.515);
        for (let j = 0; j < 10; j++)
          add(
            BOX,
            0x393933,
            [j % 3 === 0 ? 0.012 : 0.006, 0.045, 0.004],
            xx - 0.023 + j * 0.016,
            y + 0.23,
            -3.505,
          );
        add(BOX, 0x655a40, [0.101, 0.008, 0.004], xx + 0.03, y + 0.191, -3.505);
        add(
          BOX,
          0x825932,
          [0.066, 0.013, 0.006],
          xx - w * 0.33,
          y + 0.116,
          -3.516,
        );
      }
    }
  }
  for (let i = 0; i < 6; i++)
    add(BOX, 0xa47145, [0.096, 0.083, 0.67], -1.14 + i * 0.16, 0.49, -2.5);
  add(BOX, 0xc89758, [0.77, 0.46, 0.65], -0.73, 0.76, -2.5);
  add(BOX, 0xe0ac66, [0.58, 0.37, 0.61], -0.66, 1.17, -2.5, 0.08);
  put(scene, 0x285649, [1.44, 0.58, 0.09], [-0.96, 2.61, -3.56], {
    geometry: ROUND,
  });
  put(scene, C.metal, [0.055, 1.94, 0.068], [-0.96, 1.39, -3.55], {
    geometry: ROUND,
  });
  // Packing tape, routing marks and rubber ribs on the dispatch ledge.
  for (let j = 0; j < 6; j++)
    add(BOX, 0x815631, [0.018, 0.105, 0.012], -0.87 + j * 0.042, 0.784, -2.17);
  add(BOX, 0xf3d28b, [0.095, 0.46, 0.012], -0.977, 0.76, -2.171);
  for (let j = 0; j < 8; j++)
    add(BOX, 0x385551, [0.052, 0.006, 0.48], -1.122 + j * 0.092, 1.538, -1.37);
  add(BOX, 0xffb553, [0.84, 0.02, 0.02], -0.8, 1.522, -1.048);
  // Dispatch ledge at the end of the path out of storage.
  put(scene, C.pine, [0.88, 0.11, 0.64], [-0.8, 1.48, -1.37], {
    geometry: ROUND,
  });
  put(scene, 0x38473f, [0.11, 1.03, 0.11], [-0.8, 0.92, -1.37], {
    geometry: ROUND,
  });
  put(scene, C.pine, [0.68, 0.09, 0.54], [-0.8, 0.43, -1.37], {
    geometry: ROUND,
  });
  // The floating balance caption occupies the center of the belt.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      add(
        BOX,
        0xf5b859,
        [0.021, 0.025, 0.009],
        -0.8 + side * (0.29 + 0.042 * j),
        1.477,
        -1.046,
      );
  }
  const balance = [24, 23].map((units) =>
    label(
      units + " UN.",
      1.25,
      -0.96,
      2.61,
      -3.51,
      "#f6edce",
      "SALDO · ENERGÉTICO",
      2.52,
    ),
  );
  balance.forEach((sign) => scene.add(sign));
  const can = new T.Group();
  const tin = drink();
  tin.scale.setScalar(0.4);
  can.add(tin);
  can.rotation.y = 0.34;
  scene.add(can);
  finish();
  return { balance, can };
}

function workstation(scene, texture, x, floor, z, index = 1) {
  const bezel = put(scene, C.black, [1.1, 0.72, 0.15], [x, floor + 0.61, z], {
    geometry: ROUND,
  });
  put(scene, C.black, [0.21, 0.42, 0.18], [x, floor + 0.25, z - 0.045], {
    geometry: ROUND,
  });
  put(scene, C.black, [0.54, 0.046, 0.33], [x, floor + 0.027, z + 0.015], {
    geometry: ROUND,
  });
  const screen = new T.Mesh(
    new T.PlaneGeometry(1.015, 0.57),
    new T.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
      color: texture ? 0xffffff : C.pine,
    }),
  );
  screen.position.copy(bezel.position);
  screen.position.z += 0.078;
  scene.add(screen);
  if (index === 1)
    put(scene, C.black, [0.83, 0.044, 0.26], [x, floor + 0.036, z + 0.36], {
      geometry: ROUND,
    });
  if (index === 1) {
    for (let row = 0; row < 4; row++)
      for (let col = 0; col < 13; col++)
        put(
          scene,
          col === 12 && row === 3 ? C.green : 0x485450,
          [0.05, 0.009, 0.04],
          [x - 0.354 + col * 0.059, floor + 0.062, z + 0.274 + row * 0.057],
        );
    put(
      scene,
      C.glow,
      [0.042, 0.012, 0.005],
      [x + 0.434, floor + 0.296, z + 0.077],
    );
  }
  return screen;
}

function checkout(scene, texture) {
  put(scene, C.pine, [3.38, 0.98, 1.33], [3.68, 0.91, 2.38], {
    geometry: ROUND,
  });
  put(scene, C.black, [3.54, 0.1, 1.37], [3.68, 0.45, 2.38], {
    geometry: ROUND,
  });
  put(scene, 0x20846c, [3.39, 0.56, 0.039], [3.68, 0.9, 3.05], {
    geometry: ROUND,
  });
  put(scene, 0xefcd98, [3.57, 0.12, 1.48], [3.68, 1.46, 2.38], {
    geometry: ROUND,
  });
  put(scene, C.black, [1.17, 0.049, 0.93], [2.58, 1.532, 2.38], {
    geometry: ROUND,
  });
  put(scene, C.metal, [0.37, 0.049, 0.43], [3.33, 1.537, 2.63], {
    geometry: ROUND,
  });
  put(scene, 0xa4333d, [0.302, 0.052, 0.31], [3.33, 1.545, 2.63], {
    geometry: ROUND,
  });
  put(scene, 0xf56969, [0.281, 0.007, 0.019], [3.33, 1.574, 2.63], {
    material: new T.MeshBasicMaterial({ color: 0xff6a6b }),
    shadow: false,
  });
  const screen = workstation(scene, texture, 4.01, 1.53, 2.02);
  scene.add(label("CAIXA 01", 1.34, 3.54, 1.054, 3.073));
  for (let roller = 0; roller < 12; roller++)
    put(
      scene,
      0x303b3a,
      [0.012, 0.006, 0.86],
      [2.065 + roller * 0.094, 1.558, 2.38],
    );
  for (const side of [-1, 1]) {
    put(
      scene,
      0xb2bab0,
      [1.15, 0.025, 0.035],
      [2.58, 1.561, 2.38 + side * 0.45],
    );
    put(
      scene,
      0xf1ae50,
      [0.75, 0.033, 0.015],
      [3.68 + side * 1.16, 0.964, 3.078],
    );
  }
  put(scene, 0x152321, [0.32, 0.083, 0.43], [4.504, 1.569, 2.695], {
    geometry: ROUND,
  });
  put(scene, 0x86cfbf, [0.253, 0.009, 0.137], [4.504, 1.615, 2.589]);
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 3; col++)
      put(
        scene,
        row === 2 ? [0xd13c32, 0xffbe50, 0x3dac76][col] : 0x646e70,
        [0.07, 0.015, 0.048],
        [4.414 + col * 0.09, 1.616, 2.709 + row * 0.063],
      );
  const printerX = 5.065;
  put(scene, C.black, [0.49, 0.32, 0.52], [printerX, 1.68, 2.67], {
    geometry: ROUND,
  });
  put(scene, 0x354c45, [0.44, 0.06, 0.43], [printerX, 1.83, 2.67], {
    geometry: ROUND,
  });
  put(scene, C.metal, [0.41, 0.042, 0.03], [printerX, 1.765, 2.925], {
    geometry: ROUND,
  });
  put(scene, C.black, [0.35, 0.027, 0.03], [printerX, 1.776, 2.94], {
    geometry: ROUND,
  });
  put(scene, C.glow, [0.08, 0.017, 0.035], [5.1, 1.863, 2.77]);
  const paper = new T.Group();
  paper.position.set(printerX, 1.775, 2.96);
  const paperTexture = printSlip(sale(0, 7));
  const receiptMap = new T.CanvasTexture(paperTexture);
  receiptMap.colorSpace = T.SRGBColorSpace;
  const page = new T.PlaneGeometry(0.34, 1, 1, 22);
  const receipt = new T.Mesh(
    page,
    new T.MeshBasicMaterial({ map: receiptMap, side: T.DoubleSide }),
  );
  paper.add(receipt);
  scene.add(paper);
  const can = new T.Group();
  const tin = drink();
  tin.scale.setScalar(0.34);
  can.add(tin);
  can.rotation.y = 0.34;
  scene.add(can);
  const bag = shoppingBag();
  bag.position.set(5.02, 1.52, 1.87);
  bag.scale.setScalar(0.42);
  bag.rotation.y = -0.1;
  scene.add(bag);
  return { paper, can, screen, bag };
}

function selfCheckout(scene, model, texture, secondaryTexture, readyTexture) {
  // One hardware model and a constant pitch across the checkout lane.
  const stationScale = 0.415,
    pitch = 1.91,
    centerX = 3.4,
    lineZ = 1.98;
  const base = kiosk(false);
  put(base, C.black, [0.37, 0.2, 0.4], [1.35, 3.31, -0.14], {
    geometry: ROUND,
  });
  put(base, 0x7ac5bc, [0.27, 0.016, 0.18], [1.35, 3.415, -0.2], {
    geometry: ROUND,
  });

  function install(column) {
    const station = base.clone();
    station.position.set(centerX + column * pitch, 0.375, lineZ);
    station.scale.setScalar(stationScale);
    scene.add(station);
    return station;
  }
  const terminal = install(0);
  const screen = new T.Mesh(
    new T.PlaneGeometry(1.8, 3.2),
    new T.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
      color: texture ? 0xffffff : C.pine,
    }),
  );
  screen.position.set(0, 3.25, 0.012);
  terminal.add(screen);
  const paper = model.paper.clone();
  const selfSlip = new T.CanvasTexture(printSlip(sale(1, 0)));
  selfSlip.colorSpace = T.SRGBColorSpace;
  paper.children[0].geometry = paper.children[0].geometry.clone();
  paper.children[0].material = paper.children[0].material.clone();
  paper.children[0].material.map = selfSlip;
  paper.position.set(-1.53, 1.76, 0.275);
  terminal.add(paper);
  const bag = model.bag.clone();
  const groceries = shoppingBag(true);
  trayBags(bag, groceries);
  terminal.add(groceries);
  terminal.add(bag);
  const can = model.can.clone();
  can.scale.setScalar(0.83);
  terminal.add(can);
  for (const [column, map] of [
    [1, secondaryTexture],
    [-1, readyTexture],
  ]) {
    const station = install(column);
    const display = new T.Mesh(
      new T.PlaneGeometry(1.8, 3.2),
      new T.MeshBasicMaterial({
        map,
        toneMapped: false,
        color: map ? 0xffffff : C.pine,
      }),
    );
    display.position.set(0, 3.25, 0.012);
    station.add(display);
  }
  customers(scene, centerX, lineZ, pitch);
  put(scene, C.pine, [3.68, 0.49, 0.082], [3.28, 2.925, -4.73], {
    geometry: ROUND,
  });
  scene.add(
    label("AUTOATENDIMENTO", 3.42, 3.28, 2.93, -4.68, "#fff9e8", "", 6.7),
  );
  return { paper, can, screen, bag };
}

function replenishCanvas(initial = false) {
  const surface = document.createElement("canvas");
  surface.width = 640;
  surface.height = Math.round((640 * 0.57) / 1.015);
  const ctx = surface.getContext("2d");
  ctx.fillStyle = "#f0f6ee";
  ctx.fillRect(0, 0, 640, surface.height);
  ctx.fillStyle = "#245a4d";
  ctx.fillRect(0, 0, 640, 85);
  ctx.fillStyle = "#eaf7ec";
  ctx.font = "700 36px Manrope, sans-serif";
  ctx.fillText("PLANEJAR REPOSIÇÃO", 29, 52);
  ctx.fillStyle = "#314f44";
  ctx.font = "600 25px Manrope, sans-serif";
  ctx.fillText("Produto", 31, 131);
  ctx.fillText("Saldo", 299, 131);
  ctx.fillText("Repor", 495, 131);
  const rows = [
    ["Energético", "23 un.", initial ? "—" : "+10 un."],
    ["Café", "36 un.", "—"],
    ["Leite", "48 un.", "—"],
  ];
  rows.forEach(([product, balance, amount], index) => {
    const y = 161 + index * 63;
    ctx.fillStyle = !index && !initial ? "#c4efce" : "#e1eae0";
    ctx.fillRect(19, y, 602, 51);
    ctx.fillStyle = "#225a49";
    ctx.fillText(product, 31, y + 34);
    ctx.fillText(balance, 299, y + 34);
    ctx.fillText(amount, 495, y + 34);
  });
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function office(room, texture) {
  roomBase(room, {
    x: 3.78,
    z: -3.23,
    width: 5.1,
    depth: 4.1,
    color: 0xc2d4c9,
    trim: 0x356b65,
    title: "ESCRITÓRIO",
  });
  put(room, 0xd9b882, [4.81, 0.03, 3.81], [3.8, 0.38, -3.23], {
    geometry: ROUND,
  });
  put(room, 0x28564e, [2.98, 0.38, 0.055], [3.79, 3.235, -5.05], {
    geometry: ROUND,
  });
  room.add(label("ESCRITÓRIO", 2.23, 3.79, 3.235, -5.015, "#fff4dc", "", 8.8));
  const scene = new T.Group();
  scene.position.y = -1.88;
  room.add(scene);
  const { instance, finish } = fixtures(scene);
  for (let board = 0; board < 30; board++) {
    instance(
      BOX,
      0xc4a375,
      [0.012, 0.004, 3.67],
      1.49 + board * 0.159,
      2.277,
      -3.22,
    );
  }
  put(scene, C.black, [2.97, 0.087, 0.92], [3.64, 2.92, -3.83], {
    geometry: ROUND,
  });
  put(scene, 0xe6bd80, [2.91, 0.087, 0.89], [3.64, 2.974, -3.83], {
    geometry: ROUND,
  });
  put(scene, C.pine, [0.42, 0.6, 0.68], [2.47, 2.6, -3.81], {
    geometry: ROUND,
  });
  put(scene, C.pine, [0.42, 0.6, 0.68], [4.8, 2.6, -3.81], { geometry: ROUND });
  const screen = workstation(scene, texture, 3.6, 3.023, -3.91);
  put(scene, 0x9fae91, [0.66, 0.15, 0.61], [3.62, 2.59, -3.0], {
    geometry: ROUND,
  });
  put(scene, 0x799688, [0.65, 0.6, 0.12], [3.62, 2.9, -2.74], {
    geometry: ROUND,
  });
  put(scene, C.black, [0.11, 0.36, 0.11], [3.62, 2.44, -2.98], {
    geometry: ROUND,
  });
  put(scene, 0xd5ddbb, [0.98, 0.72, 0.078], [5.46, 4.22, -4.99], {
    geometry: ROUND,
  });
  const chart = new T.Group();
  chart.position.set(5.46, 3.97, -4.943);
  scene.add(chart);
  const bars = fixtures(chart);
  instance(BOX, 0x6a9182, [0.749, 0.012, 0.018], 5.44, 3.954, -4.943);
  for (let i = 0; i < 7; i++) {
    const h = 0.09 + ((i * 5) % 7) * 0.054;
    bars.instance(
      BOX,
      i % 3 ? C.green : 0xe6ab53,
      [0.047, h, 0.018],
      -0.3 + i * 0.092,
      h / 2,
      0,
    );
  }
  bars.finish();
  // Cabinet seams and a small desk organizer.
  for (const y of [2.721, 3.08])
    instance(BOX, 0x11342b, [0.594, 0.016, 0.024], 5.64, y, -3.521);
  for (let i = 0; i < 3; i++) {
    instance(
      CAN,
      [0x417569, 0xd78747, 0x2f4150][i],
      [0.023, 0.202 + i * 0.035, 0.023],
      4.816 + 0.033 * i,
      3.139,
      -4.076,
    );
    instance(
      BOX,
      0xb4c193,
      [0.51, 0.02, 0.034],
      3.62,
      2.325,
      -2.98,
      (i * Math.PI) / 3,
    );
  }
  instance(CAN, 0xbc7040, [0.14, 0.147, 0.14], 4.85, 3.092, -4.076);
  instance(CAN, 0xeeb568, [0.147, 0.022, 0.147], 4.85, 3.162, -4.076);
  put(scene, C.pine, [0.67, 1.23, 0.65], [5.64, 2.91, -3.85], {
    geometry: ROUND,
  });
  put(scene, 0xadc5ae, [0.62, 0.04, 0.59], [5.64, 3.55, -3.85], {
    geometry: ROUND,
  });
  for (const y of [2.56, 2.91, 3.25])
    instance(BOX, C.metal, [0.26, 0.04, 0.03], 5.64, y, -3.51);
  plant(instance, 1.9, 2.29, -4.22, 0.86);
  for (let i = 0; i < 4; i++) {
    const xx = 5.57 + 0.096 * i;
    instance(
      BOX,
      [C.pine, 0xe59b41, 0x50839a, 0xd56c48][i],
      [0.089, 0.286, 0.33],
      xx,
      3.718,
      -3.881,
    );
    instance(BOX, 0xf5edcb, [0.069, 0.101, 0.007], xx, 3.752, -3.712);
    instance(BOX, C.black, [0.034, 0.03, 0.008], xx, 3.657, -3.712);
  }
  instance(BOX, C.metal, [0.03, 0.41, 0.03], 2.485, 3.236, -3.916);
  instance(CAN, 0x234b4a, [0.245, 0.041, 0.245], 2.485, 3.039, -3.916);
  instance(BOX, C.metal, [0.312, 0.023, 0.026], 2.627, 3.432, -3.916);
  instance(CAN, C.pine, [0.262, 0.13, 0.262], 2.77, 3.373, -3.916);
  instance(CAN, 0xffdf87, [0.237, 0.019, 0.237], 2.77, 3.302, -3.916);
  instance(ROUND, 0x344a49, [0.385, 0.016, 0.329], 4.28, 3.031, -3.95);
  instance(fruit, 0xbfc9c0, [0.105, 0.064, 0.177], 4.29, 3.067, -3.928);
  put(scene, 0xf3e8ce, [0.66, 0.014, 0.41], [4.57, 3.022, -3.63], {
    geometry: ROUND,
  });
  for (let line = 0; line < 5; line++) {
    instance(
      BOX,
      0x82a797,
      [0.43, 0.004, 0.014],
      4.56,
      3.032,
      -3.76 + 0.048 * line,
    );
  }
  put(scene, 0x456b5b, [0.027, 0.023, 0.29], [4.82, 3.045, -3.65], {
    geometry: ROUND,
  });
  put(room, C.pine, [2.48, 0.51, 0.07], [3.38, 2.54, -5.04], {
    geometry: ROUND,
  });
  const planning = label(
    "REPOSIÇÃO  +10",
    2.22,
    3.38,
    2.54,
    -5.0,
    "#e1f2dc",
    "",
    6.3,
  );
  room.add(planning);
  batchFurniture(scene);
  finish();
  return { screen, planning, chart };
}

function path(scene, start) {
  const trail = new T.CatmullRomCurve3(
    [
      start,
      v(3.15, 0.52, 1.66),
      v(1.51, 0.47, 1.6),
      v(1.37, 0.48, -1.69),
      v(-0.2, 0.51, -2.28),
      v(-4.89, 0.51, -2.79),
      v(-6.64, 0.54, -4.03),
      v(-8.09, 0.55, -6.89),
      v(-2.16, 1.08, -2.8).add(STOCK_AT),
      v(-3.51, 0.53, -3.11),
      v(3.83, 0.52, -3.28),
      v(7.78, 0.57, -5.19),
      v(3.67, 1.15, -3.9).add(OFFICE_AT),
    ],
    false,
    "centripetal",
  );
  const geometry = new T.TubeGeometry(trail, 200, 0.026, 5, false);
  const material = new T.MeshBasicMaterial({
    color: C.glow,
    transparent: true,
    opacity: 0.87,
  });
  const ribbon = new T.Mesh(geometry, material);
  const pulse = new T.Mesh(
    new T.SphereGeometry(0.085, 12, 10),
    new T.MeshBasicMaterial({ color: 0xc3ffd5 }),
  );
  scene.add(ribbon, pulse);
  return { trail, ribbon, pulse, triangles: geometry.index.count };
}

const SHOTS = [
  [0, v(9.6, 7.4, 15.6), v(0.25, 1.27, 0.49)],
  [1, v(7.4, 4.17, 6.84), v(3.75, 1.54, 2.11)],
  [2, v(1.8, 10.7, 5.25), v(-2.1, 0.66, -2.1)],
  [2.48, v(-4.8, 7.04, -0.24), v(-7.4, 1.25, -5.68)],
  [3, v(-6.9, 4.6, -3.62), v(-10.5, 1.64, -8.26)],
  [3.53, v(1.1, 9.1, 5.43), v(-3.4, 1.25, -0.85)],
  [4, v(7.6, 3.44, 5.83), v(4.64, 1.64, 2.61)],
  [4.49, v(13.7, 8.6, 4.44), v(6.3, 1.48, -1.5)],
  [5, v(15.5, 4.65, -2.65), v(11.36, 1.57, -7.82)],
  [5.48, v(15.1, 11.4, 5.1), v(5.4, 1.2, -4.24)],
  [6, v(11.38, 20.5, 27.0), v(0.74, 1.02, -3.9)],
  [7, v(9.2, 21.6, 31.0), v(0.77, 0.9, -3.92)],
];

const EYES = new T.CatmullRomCurve3(
  SHOTS.map(([, eye]) => eye),
  false,
  "centripetal",
);
const AIMS = new T.CatmullRomCurve3(
  SHOTS.map(([, , aim]) => aim),
  false,
  "centripetal",
);

function shotTime(p) {
  const last = SHOTS.length - 1;
  if (p >= SHOTS[last][0]) return 1;
  const next = SHOTS.findIndex(([progress]) => progress > p);
  const start = SHOTS[next - 1][0];
  const end = SHOTS[next][0];
  return (next - 1 + (p - start) / (end - start)) / last;
}

function frameBounds(camera, target, bounds, margin, strength = 1) {
  const forward = v(0, 0, 0).subVectors(target, camera.position).normalize();
  const right = v(0, 0, 0).crossVectors(forward, camera.up).normalize();
  const up = v(0, 0, 0).crossVectors(right, forward).normalize();
  const tangent = Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)) * margin;
  const min = bounds.min;
  const max = bounds.max;
  let retreat = 0;
  for (const x of [min.x, max.x]) {
    for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) {
        const local = v(x, y, z).sub(camera.position);
        const depth = local.dot(forward);
        retreat = Math.max(
          retreat,
          Math.abs(local.dot(right)) / (tangent * camera.aspect) - depth,
          Math.abs(local.dot(up)) / tangent - depth,
        );
      }
    }
  }
  camera.position.addScaledVector(forward, -retreat * strength);
}

export async function store(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.23;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 140);
  scene.add(new T.HemisphereLight(0xf0f1d6, 0x364f46, 2.35));
  const key = new T.DirectionalLight(0xffe8bf, 3.1);
  key.position.set(-4, 12, 8);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1536);
  key.shadow.camera.left = key.shadow.camera.bottom = -18;
  key.shadow.camera.right = key.shadow.camera.top = 18;
  key.shadow.camera.far = 45;
  key.shadow.normalBias = 0.018;
  scene.add(key);
  const rim = new T.DirectionalLight(0x9ae6de, 2.0);
  rim.position.set(7, 7, -7);
  scene.add(rim);

  const loader = new T.TextureLoader();
  const [beforeSale, pdv, selfBefore, selfAfter, selfPayment] =
    await Promise.all(
      [
        "pdvAntes.png",
        "pdv1-7.png",
        "selfAntes.png",
        "self1.png",
        "self2.png",
      ].map(async (name) => {
        try {
          const texture = await loader.loadAsync(
            new URL("screens/" + name, document.baseURI).href,
          );
          texture.colorSpace = T.SRGBColorSpace;
          texture.anisotropy = 4;
          return texture;
        } catch {
          return null;
        }
      }),
    );

  const sales = new T.Group();
  const stock = new T.Group();
  const admin = new T.Group();
  stock.position.copy(STOCK_AT);
  admin.position.copy(OFFICE_AT);
  scene.add(sales, stock, admin);
  const { facade, fronts } = architecture(sales);
  merchandise(sales);
  aisleShopper(sales);
  const checkoutGroup = new T.Group();
  const selfGroup = new T.Group();
  sales.add(checkoutGroup, selfGroup);
  const operator = checkout(checkoutGroup, beforeSale);
  const self = selfCheckout(
    selfGroup,
    operator,
    selfBefore,
    selfPayment,
    selfAfter,
  );
  const inventory = stockRoom(stock);
  const planningStart = replenishCanvas(true);
  const planningDone = replenishCanvas();
  const management = office(admin, planningStart);
  const tracks = [
    path(scene, v(3.33, 1.59, 2.63)),
    path(scene, v(3.65, 1.21, 2.49)),
  ];
  const frontMaterials = new Map();
  facade.traverse((item) => {
    if (item.isMesh && !frontMaterials.has(item.material)) {
      frontMaterials.set(item.material, [
        item.material.opacity,
        item.material.transparent,
        item.material.depthWrite,
      ]);
    }
  });
  [sales, stock, admin, checkoutGroup].forEach(batchFurniture);
  const salesBox = new T.Box3().setFromObject(sales);
  const stockBox = new T.Box3().setFromObject(stock);
  const officeBox = new T.Box3().setFromObject(admin);
  const panorama = salesBox.clone().union(stockBox).union(officeBox);
  const tills = [
    new T.Box3(v(1.82, 0.3, 1.6), v(5.54, 2.25, 3.2)),
    new T.Box3(v(0.99, 0.35, 0.24), v(6.24, 3.31, 3.67)),
  ];
  const selfPrinter = new T.Box3(v(2.36, 0.64, 1.88), v(3.4, 2.22, 2.85));
  let width = 0;
  let height = 0;
  let previousShadow, lastProgress, lastTurn, lastMode;

  function setScreen(screen, texture) {
    if (screen.material.map === texture) return;
    screen.material.map = texture;
    screen.material.color.set(texture ? 0xffffff : C.pine);
    screen.material.needsUpdate = true;
  }

  function receiptProgress(p) {
    return Math.max(0.005, T.MathUtils.smoothstep(p, 3.52, 4.12));
  }

  function render(progress, turn = 0, mode = 0) {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    const resize = w !== width || h !== height;
    if (
      !resize &&
      progress === lastProgress &&
      turn === lastTurn &&
      mode === lastMode
    )
      return;
    lastProgress = progress;
    lastTurn = turn;
    lastMode = mode;
    if (resize) {
      renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.35), 1.6));
      width = w;
      height = h;
      camera.aspect = w / h;
      renderer.setSize(w, h, false);
    }
    const p = T.MathUtils.clamp(progress, 0, 7);
    const t = shotTime(p);
    const target = AIMS.getPoint(t);
    const eye = EYES.getPoint(t);
    const isSelf = mode === 1;
    const active = isSelf ? self : operator;
    const till = isSelf ? 1 : 0;
    const focus = Math.max(
      0,
      1 - Math.abs(p - 1) * 1.35,
      1 - Math.abs(p - 4) * 1.35,
    );
    if (isSelf) {
      const selfCounter = Math.max(0, 1 - Math.abs(p - 1) * 1.65);
      const selfFiscal = Math.max(0, 1 - Math.abs(p - 4) * 1.65);
      target.x -= 0.3 * selfCounter + 1.75 * selfFiscal;
      target.y += 0.11 * selfCounter - 0.12 * selfFiscal;
      target.z -= 0.2 * selfCounter + 0.26 * selfFiscal;
      eye.x += 0.74 * selfCounter - 2.76 * selfFiscal;
      eye.y += 0.91 * selfCounter - 0.32 * selfFiscal;
      eye.z += 1.24 * selfCounter - 1.54 * selfFiscal;
      target.lerp(v(3.18, 1.58, 2.02), selfCounter);
      eye.lerp(
        v(3.17, 3.55, 2.02 + Math.max(6.73, 11.1 / camera.aspect)),
        selfCounter,
      );
    }
    const orbit = Number.isFinite(turn)
      ? T.MathUtils.clamp(turn, -0.25, 0.25)
      : 0;
    eye
      .sub(target)
      .applyAxisAngle(v(0, 1, 0), orbit)
      .add(target);
    camera.fov = 36 + Math.max(0, 1.1 - camera.aspect) * 26;
    camera.updateProjectionMatrix();
    camera.position.copy(eye);
    const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, 0.88, 1.38);
    if (p < 0.62)
      frameBounds(
        camera,
        target,
        salesBox,
        0.88,
        1 - T.MathUtils.smoothstep(p, 0.22, 0.62),
      );
    if (p > 5.43)
      frameBounds(
        camera,
        target,
        panorama,
        0.89,
        T.MathUtils.smoothstep(p, 5.43, 5.96),
      );
    if (narrow > 0) {
      const counterBounds = isSelf && p > 3.4 ? selfPrinter : tills[till];
      frameBounds(camera, target, counterBounds, 0.84, focus * narrow);
      const stockFocus = Math.max(0, 1 - Math.abs(p - 3) * 2.1);
      if (stockFocus > 0)
        frameBounds(camera, target, stockBox, 0.9, stockFocus * narrow);
      const officeFocus = Math.max(0, 1 - Math.abs(p - 5) * 2.1);
      if (officeFocus > 0)
        frameBounds(camera, target, officeBox, 0.9, officeFocus * narrow);
    }
    // Constrain the crossing to the opening, even after orbit and mobile framing.
    if (!isSelf && p < 1) {
      const align = T.MathUtils.smoothstep(p, 0, 0.43);
      const enter = T.MathUtils.smoothstep(p, 0.33, 0.74);
      const reveal = T.MathUtils.smoothstep(p, 0.73, 1);
      const weight = align * (1 - reveal);
      camera.position.lerp(
        v(
          0,
          1.78 + 0.46 * T.MathUtils.smoothstep(p, 0.58, 0.76),
          7.25 - 4.02 * enter,
        ),
        weight,
      );
      target.lerp(
        v(0.54, 1.65, 0.1).lerp(
          v(3.75, 1.54, 2.11),
          T.MathUtils.smoothstep(p, 0.51, 0.753),
        ),
        weight,
      );
    }
    // Track the actual package as it clears the pallet, in both directions.
    const removed = T.MathUtils.smoothstep(p, 2.65, 3.0);
    inventory.can.position.set(
      -0.68 - 0.12 * removed,
      1.36 + 0.18 * removed + 0.16 * Math.sin(removed * Math.PI),
      -2.52 + removed * 1.15,
    );
    const close =
      T.MathUtils.smoothstep(p, 2.25, 2.69) *
      (1 - T.MathUtils.smoothstep(p, 3.14, 3.52));
    if (close > 0) {
      const focusAt = inventory.can.position.clone().add(STOCK_AT);
      const span = Math.max(2.12, 2.18 / camera.aspect);
      target.lerp(focusAt.clone().add(v(-0.05, 0.405, 0)), close);
      camera.position.lerp(
        focusAt.clone().add(v(0.155 * span, 0.83, span)),
        close,
      );
    }
    const planFocus =
      T.MathUtils.smoothstep(p, 4.5, 4.88) *
      (1 - T.MathUtils.smoothstep(p, 5.15, 5.54));
    if (planFocus > 0) {
      target.lerp(v(11.46, 2.01, -8.92), planFocus);
      camera.position.lerp(
        v(
          12.06 + (p - 5) * 1.35,
          2.87,
          -8.92 + Math.max(5.12, 6.35 / camera.aspect) - (p - 5) * 1.5,
        ),
        planFocus,
      );
    }
    camera.lookAt(target);
    const slide = T.MathUtils.smoothstep(p, 0.04, 0.49);
    const dissolve = T.MathUtils.smoothstep(p, 0.66, 0.735);
    facade.visible = dissolve < 1;
    if (facade.visible) {
      for (const [
        material,
        [opacity, transparent, depthWrite],
      ] of frontMaterials) {
        material.transparent = transparent || dissolve > 0;
        material.depthWrite = depthWrite && dissolve === 0;
        material.opacity = opacity * (1 - dissolve);
      }
    }
    fronts[0].position.x = -0.67 - slide * 0.91;
    fronts[1].position.x = 0.67 + slide * 0.91;
    checkoutGroup.visible = !isSelf;
    selfGroup.visible = isSelf;
    stock.visible = p > 1.22;
    admin.visible = p > 4.38;
    // The store returns from the close-up with the sale already complete.
    const packed = isSelf || p > 1.001;
    const pack = isSelf ? 1 : T.MathUtils.smoothstep(p, 1, 1.12);
    setScreen(active.screen, isSelf ? selfAfter : packed ? pdv : beforeSale);
    const can = active.can;
    const destination = active.bag.localToWorld(v(0, 0.72, -0.18));
    can.parent.worldToLocal(destination);
    can.position.copy(destination);
    if (!isSelf) {
      can.position.lerpVectors(v(2.61, 1.567, 2.63), destination, pack);
      can.position.y += 0.64 * Math.sin(pack * Math.PI);
      can.scale.setScalar(1 - 0.1 * pack);
    }
    const feed = receiptProgress(p);
    active.paper.visible = p > 3.52;
    if (active.paper.visible) {
      const sheet = active.paper.children[0];
      const { width, height } = sheet.material.map.image;
      active.paper.scale.setScalar(isSelf ? 2.15 : 1);
      const { position, uv } = sheet.geometry.attributes;
      const radius = isSelf ? 0.095 : 0.19;
      for (let i = 0; i < position.count; i++) {
        const t = Math.floor(i / 2) / 22;
        const distance = ((0.34 * height) / width) * feed * t;
        const angle = Math.min(Math.PI / 2, distance / radius);
        position.setY(
          i,
          radius * (Math.cos(angle) - 1) -
            Math.max(0, distance - (radius * Math.PI) / 2),
        );
        position.setZ(i, radius * Math.sin(angle));
        uv.setY(i, feed * (1 - t));
      }
      position.needsUpdate = uv.needsUpdate = true;
      sheet.frustumCulled = false;
    }
    inventory.balance[0].visible = removed < 0.65;
    inventory.balance[1].visible = removed >= 0.65;
    const planned = p >= 4.67;
    management.planning.visible = planned;
    management.chart.scale.y =
      0.32 + 0.68 * T.MathUtils.smoothstep(p, 4.55, 4.98);
    setScreen(management.screen, planned ? planningDone : planningStart);
    const drawn =
      T.MathUtils.smoothstep(p, 1.28, 2.98) * 0.668 +
      T.MathUtils.smoothstep(p, 4.46, 5.32) * 0.332;
    tracks.forEach(({ trail, ribbon, pulse, triangles }, index) => {
      ribbon.visible = index === till && drawn > 0.005 && close < 0.48;
      pulse.visible = ribbon.visible && p < 6.84;
      if (ribbon.visible) {
        ribbon.geometry.setDrawRange(
          0,
          Math.floor((triangles * drawn) / 6) * 6,
        );
        pulse.position.copy(trail.getPoint(drawn));
      }
    });
    const shadowState = [
      till,
      facade.visible,
      Math.round(slide * 5),
      stock.visible,
      admin.visible,
      packed,
    ].join("/");
    if (previousShadow !== shadowState) {
      renderer.shadowMap.needsUpdate = true;
      previousShadow = shadowState;
    }
    renderer.render(scene, camera);
  }

  render(0);
  return render;
}
