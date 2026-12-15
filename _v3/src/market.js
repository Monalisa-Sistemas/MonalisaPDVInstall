import { produce } from "./produce.js";
import { canSize, shelfHeight } from "./grip.js";
import * as T from "three";
import {
  batch,
  pi,
  dark,
  teal,
  gold,
  wood,
  milk,
  steel,
  add,
  sign,
  shade,
  ground,
  rnd,
  texture,
} from "./parts.js";
import { stock } from "./stock.js";
import { shelfCan } from "./monstruoso.js";
function labels() {
  const names =
    "SOLAR Lume VIVA Grão névoa Serra FAVA Ponto Caju Viva Bora MEL Campo Brisa Raiz Sabor Lua ORLA DOCE Pura BEM Serra Maré Noz Real Lima Luar Flor Sol Trigo".split(
      " ",
    );
  const colors = [
    "#e35432",
    "#ee9733",
    "#428275",
    "#223954",
    "#ab3736",
    "#257290",
    "#7a9f4c",
    "#742745",
    "#cb6240",
    "#166755",
  ];
  return texture(1024, 1024, (c) => {
    for (let i = 0; i < 30; i++) {
      c.save();
      c.translate((i % 6) * 170, Math.floor(i / 6) * 204);
      const col = colors[i % 10];
      c.fillStyle = col;
      c.fillRect(0, 0, 170, 204);
      c.fillStyle = "#fff1ce";
      c.fillRect(0, 0, 170, 12);
      c.fillRect(0, 193, 170, 11);
      if (i % 3 === 0) {
        c.fillStyle = "#ffcc68";
        c.beginPath();
        c.moveTo(0, 171);
        c.lineTo(170, 5);
        c.lineTo(170, 64);
        c.lineTo(0, 191);
        c.fill();
      }
      c.fillStyle = i % 4 === 0 ? "#ffdb85" : "#fff1ce";
      c.beginPath();
      if (i % 3 === 1) c.roundRect(21, 53, 128, 115, 13);
      else c.arc(85, 109, 60, 0, 7);
      c.fill();
      c.fillStyle = col;
      c.font = i % 2 ? "bold 39px Georgia" : "900 36px Arial";
      c.textAlign = "center";
      c.fillText(names[i], 85, 116, 119);
      c.font = "bold 13px Arial";
      c.fillText(
        [
          "LARANJA",
          "TROPICAL",
          "INTEGRAL",
          "GELEIA",
          "CEREAL",
          "CAFÉ",
          "MINERAL",
          "BISCOITO",
        ][i % 8],
        85,
        140,
      );
      c.fillStyle = "#ffda81";
      c.fillRect(12, 15, 146, 4);
      c.fillRect(12, 184, 146, 4);
      c.fillStyle = "#fff8da";
      c.fillRect(0, 0, 170, 10);
      c.beginPath();
      c.ellipse(85, 53, 9, 20, 0.82, 0, 7);
      c.fill();
      c.restore();
    }
  });
}
export function market(parent, fruit, models, drink) {
  const cans = [];
  const { put, b, r, o, done } = batch(parent);
  ground(parent, 25, 18, -9, false);
  b(0xb09875, 0, 2, -17.5, 25, 5, 0.2);
  b(0x222527, 0, 4.34, -8.8, 25, 0.25, 17.6);
  // The rows at ±12 m would bury the lights in the walls, with the
  // brackets exactly flush with the inner wall faces at ±11.89 m.
  for (let i = -11; i <= 11; i++) {
    b(0x655345, i, 4.11, -8.8, 0.1, 0.21, 17.6);
    if (i % 3 === 0)
      for (let j = -15; j < 0; j += 3) {
        b(0x66665b, i, 3.88, j, 0.22, 0.13, 2.74);
        put("light", 0xfffceb, i, 3.8, j, 0.19, 0.04, 2.7);
      }
  }
  for (let z = -16; z < 0; z += 3) b(0x937959, 0, 4.02, z, 25, 0.17, 0.12);
  const { place: pack, build } = stock(parent, models, labels());
  for (const d of [-1, 1]) {
    // Meet the ceiling (underside at 4.215 m) even at grazing angles.
    b(dark, d * 11.98, 2.115, -9, 0.18, 4.23, 18);
    for (const [k, x0] of [1.62, 5.1, 8.6].entries()) {
      const x = d * x0;
      // Stagger the ends of the back, plinth, trim and shelves.
      b(dark, x + d * 0.42, 0.97, -7.9, 0.08, 1.94, 8.21);
      b(0x103e36, x + d * 0.2, 0.096, -7.9, 0.55, 0.19, 8.2);
      shade(parent, x, -7.91, 2.1, 10.45);
      for (let j = 0; j <= 5; j++) {
        b(steel, x + d * 0.41, 1, -3.8 - j * 1.63, 0.07, 2, 0.056);
        for (let n = 0; n < 16; n++)
          b(
            dark,
            x + d * 0.37,
            0.18 + n * 0.11,
            -3.8 - j * 1.63,
            0.01,
            0.04,
            0.022,
          );
      }
      for (let row = 0; row < 5; row++) {
        const y = 0.202 + row * 0.367;
        b(milk, x + d * 0.18, y, -7.9, 0.5, 0.043, 8.18);
        b(teal, x - d * 0.077, y, -7.9, 0.035, 0.067, 8.19);
        put(
          "light",
          0xffdd92,
          x - d * 0.096,
          y + 0.025,
          -7.9,
          0.004,
          0.009,
          8.18,
        );
        for (let i = 0; i < 40; i++) {
          if (k > 0 && i % 2 === 1) continue;
          const z = -3.99 - i * 0.2,
            id = (row * 7 + Math.floor(i / 4) + k * 3 + (d === 1 ? 2 : 0)) % 30;
          if (i % 3 === 0) {
            b(i % 4 ? milk : gold, x - d * 0.098, y, z, 0.009, 0.041, 0.103);
            b(dark, x - d * 0.105, y, z, 0.005, 0.021, 0.046);
          }
          if (d === 1 && k === 0 && row === 3 && i >= 7 && i <= 14) {
            if (i === 10)
              sign(
                parent,
                "R$ 5,99",
                0.235,
                0.062,
                1.513,
                y,
                z,
                "#ffb24c",
                "#152e29",
                -pi / 2,
              );
            if (i !== 10) cans.push([1.7, shelfHeight, z]);
          } else
            pack(
              x + d * (k ? 0.13 : 0.081),
              y + 0.022,
              z,
              k === 0 ? 0.158 : 0.27,
              0.218 + (0.034 * (id % 3)) / 2,
              id,
              d,
              id % 8,
            );
        }
      }
      b(dark, x + d * 0.18, 0.996, -3.757, 0.61, 2, 0.11);
      b(wood, x + d * 0.18, 1, -3.69, 0.58, 1.94, 0.037);
      sign(
        parent,
        "0" + (k * 2 + (d === 1 ? 2 : 1)),
        0.55,
        0.57,
        x + d * 0.18,
        1.65,
        -3.665,
      );
      sign(
        parent,
        ["MASSAS", "BEBIDAS", "CAFÉS", "CEREAIS", "MOLHOS", "GRÃOS"][
          k * 2 + (d === 1 ? 1 : 0)
        ],
        0.55,
        0.19,
        x + d * 0.18,
        1.26,
        -3.66,
        "#f78936",
        "#113e37",
      );
      for (let i = 0; i < 10; i++)
        b(
          0x713921,
          x + d * 0.18 + (i - 4.5) * 0.055,
          0.601,
          -3.662,
          0.016,
          1.09,
          0.019,
        );
    }
    for (let z of [-5.17, -10.8]) {
      const x = d * 2.15;
      for (const a of [-0.91, 0.91])
        r(dark, x + a, 3.675, z, 0.013, 0.97, 0.013);
      b(dark, x, 2.958, z, 2.61, 0.56, 0.08);
      sign(
        parent,
        z < -8
          ? d < 0
            ? "05    Padaria"
            : "06    Hortifrúti"
          : d < 0
            ? "01    Mercearia"
            : "02    Bebidas",
        2.57,
        0.51,
        x,
        2.96,
        z + 0.043,
      );
      b(gold, x, 2.67, z, 2.6, 0.036, 0.085);
    }
  }

  for (let i = -4; i <= 4; i++) {
    const x = i * 2.14;
    b(dark, x, 1.33, -16.72, 2.13, 2.66, 1.1);
    b(0xbad9ca, x, 1.27, -16.14, 2.02, 2.22, 0.08);
    for (let k = 0; k < 5; k++) {
      const y = k * 0.41 + 0.25;
      b(milk, x, y, -15.89, 2, 0.036, 0.44);
      for (let j = 0; j < 10; j++) {
        const a = x + (j - 4.5) * 0.194;
        pack(
          a,
          y + 0.018,
          -15.91,
          0.151,
          0.306,
          (Math.floor(j / 4) + k * 3) % 30,
          0,
          1,
        );
      }
    }
    for (const d of [-1, 1]) {
      put("light", milk, x + d * 0.975, 1.3, -15.69, 0.019, 2.25, 0.03);
      put("glass", 0xeeffff, x + d * 0.48, 1.31, -15.64, 0.94, 2.23, 0.011);
      r(steel, x + d * 0.09, 1.26, -15.58, 0.035, 0.56, 0.035);
    }
  }
  sign(parent, "R E F R I G E R A D O S", 5.8, 0.68, 0, 3.07, -16.3);
  build();
  produce(parent, fruit);
  // All shelf labels share one geometry and atlas. The hero remains independently animated.
  const contact = shade(parent, 0, 0, 0.184, 0.164, shelfHeight + 0.0006);
  const bases = new T.InstancedMesh(
    contact.geometry,
    contact.material,
    cans.length,
  );
  cans.forEach(([x, y, z], i) => {
    contact.position.set(x, shelfHeight + 0.0006, z);
    contact.updateMatrix();
    bases.setMatrixAt(i, contact.matrix);
  });
  parent.add(bases);
  contact.position.set(1.7, shelfHeight + 0.0006, -5.99);
  contact.material = contact.material.clone();
  const unit = shelfCan(drink);
  unit.updateMatrixWorld();
  unit.traverse((part) => {
    if (!part.isMesh) return;
    const copies = new T.InstancedMesh(
      part.geometry,
      part.material,
      cans.length,
    );
    const pose = new T.Object3D();
    pose.scale.setScalar(canSize);
    pose.rotation.y = -1.57;
    cans.forEach((pos, i) => {
      pose.position.set(...pos);
      pose.updateMatrix();
      copies.setMatrixAt(i, pose.matrix.multiply(part.matrixWorld));
    });
    parent.add(copies);
  });
  done(false);
  shade(parent, 0, -13.3, 6, 3);
  return (p) => {
    contact.material.opacity = 1 - T.MathUtils.smoothstep(p, 1.56, 1.71);
  };
}
