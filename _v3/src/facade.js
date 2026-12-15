import { entrada } from "./entrada.js";
import { plant } from "./trees.js";
import { cars } from "./car.js";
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
export function facade(parent, front, vegetation, vehicles, entrance) {
  parent.add(front);
  // End the pavement at the inner edge of the curb, not across its top.
  ground(parent, 38, 7.4, 3.7, true);
  const { put, b, r, o, done } = batch(parent);
  const trees = [];
  b(0x484c49, 0, -0.142, 13, 52, 0.12, 11);
  b(0xada497, 0, -0.065, 7.48, 38, 0.13, 0.16);
  for (let i = -4; i < 5; i++)
    b(milk, i * 0.56, -0.078, 10.42, 0.32, 0.008, 5.48);
  for (let i = -6; i <= 6; i++)
    if (Math.abs(i) > 1)
      b(
        0xf6e7c8,
        i * 2.9 - Math.sign(i) * 1.95,
        -0.078,
        10.3,
        0.073,
        0.008,
        4.8,
      );
  b(dark, 0, 5.03, 0.4, 25.6, 3.3, 0.94);
  b(0x291e1a, 0, 5.05, 1.12, 25.33, 3.32, 0.56);
  for (let i = -81; i <= 81; i++)
    b(
      [0x975032, 0xa46036, 0xa75630, 0x874224][((i * i) % 7) % 4],
      i * 0.155,
      5.05,
      1.42,
      0.105,
      3.16,
      0.207,
    );
  for (const y of [3.55, 6.58]) {
    b(dark, 0, y, 0.96, 25.7, 0.27, 1.87);
    put("light", 0xffdd92, 0, y - 0.071, 1.901, 25.66, 0.022, 0.018);
  }
  for (let i = -10; i <= 10; i++) {
    b(wood, 0, 3.403, 1.01 + i * 0.085, 25.5, 0.034, 0.062);
    if (i % 2 === 0) put("bulb", 0xfff9e2, i, 3.374, 1.27, 0.237, 0.037, 0.237);
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = d * (2.59 + i * 1.84);
      put("glass", 0xa1c1ce, x, 1.68, 0, 1.82, 3.41, 0.048);
      b(dark, x + d * 0.9, 1.71, 0, 0.074, 3.42, 0.145);
      b(0x152622, x, 0.112, 0, 1.84, 0.224, 0.14);
      b(0xf4e8bf, x, 1.011, 0.043, 1.84, 0.042, 0.016);
    }
    for (const x of [3.6, 9.1, 12.3]) {
      b(dark, d * x, 1.72, 0.92, 0.49, 3.44, 1.65);
      for (let i = 0; i < 5; i++)
        b(0x165747, d * x + (i - 2) * 0.1, 1.71, 1.763, 0.072, 3.38, 0.08);
      b(0x143c34, d * x, 0.16, 1.01, 0.65, 0.32, 1.63);
      put("light", 0xffcc80, d * x, 2.08, 1.818, 0.043, 1.71, 0.04);
    }
    shade(parent, d * 5.12, 2.62, 2.77, 1.23);
    for (let j = 0; j < 4; j++) {
      const x = d * (1.99 + j * 0.43);
      for (let i = 0; i < 11; i++)
        r(0xe9a83e, x, 0.007, 1.3 + 0.455 * i, 0.095, 0.012, 0.095);
    }
    for (const [x, z] of [
      [2.82, 3.04],
      [7.9, 2.57],
      [6.54, 6.73],
      [11.66, 5.64],
    ]) {
      const a = d * x;
      shade(parent, a, z, 2.8, 2.1);
      r(0x53695d, a, 0.26, z, 1.126, 0.51, 1.126);
      r(dark, a, 0.54, z, 1.16, 0.11, 1.16);
      r(0x443328, a, 0.604, z, 1.052, 0.027, 1.052);
      trees.push(plant(parent, vegetation, a, z, x >= 4));
    }
    for (let i = 0; i < 6; i++)
      b(0x9d9481, d * (14.2 + i * 3.24), 1.8, -4, 3.2, 7 + rnd() * 9, 7);
  }
  for (let i = 0; i < 5; i++) {
    const x = 6.8 + i * 0.54;
    for (const a of [-1, 1])
      r(steel, x, 0.44, 4.2 + a * 0.43, 0.043, 0.87, 0.043);
    r(steel, x, 0.862, 4.2, 0.043, 0.885, 0.043, 0, 0, pi / 2);
  }
  cars(parent, vehicles);
  entrada(parent, entrance);
  b(dark, 0, 3.22, 0.05, 3.57, 0.44, 0.28);
  b(0x172321, 0, 3.045, 0.19, 0.28, 0.089, 0.07);
  put("light", 0x53ecbd, 0, 3.043, 0.228, 0.042, 0.023, 0.01);
  sign(parent, "E  N  T  R  A  D  A", 3.57, 0.44, 0, 3.22, 0.195);
  b(dark, 0, 0.008, 0.97, 3.5, 0.014, 1.744);
  for (let i = -10; i <= 10; i++)
    b(0x30524a, 0, 0.017, 0.97 + i * 0.074, 3.37, 0.005, 0.027);
  done();
  const doors = [-1, 1].map((d) => {
    const g = add(parent, new T.Group());
    const s = batch(g);
    s.put("glass", 0xadcace, 0, 1.49, 0.117, 1.653, 2.98, 0.031);
    for (const j of [-1, 1]) {
      s.b(dark, j * 0.811, 1.51, 0.122, 0.05, 3, 0.065);
      s.b(dark, 0, 1.51 + j * 1.443, 0.119, 1.64, 0.119, 0.065);
    }
    // Both safety stripes fit between the vertical door frames.
    const clearWidth = 2 * 0.811 - 0.05;
    s.b(gold, 0, 1.01, 0.146, clearWidth, 0.06, 0.017);
    s.b(milk, 0, 1.071, 0.146, clearWidth, 0.011, 0.017);
    s.done(false);
    return [g, d];
  });
  return (p, t) => {
    for (const [m, d] of doors)
      m.position.x = d * (0.835 + 1.64 * T.MathUtils.smoothstep(p, 0.19, 0.55));
    trees.forEach((update) => update(t));
  };
}
