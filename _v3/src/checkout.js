import { counterPrinter, thermal } from "./thermal.js";
import { station } from "./station.js";
import { pinpad } from "./pinpad.js";
import { beforeSale } from "./sale.js";
import * as T from "three";
import { makeBag } from "./groceries.js";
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
  decal,
} from "./parts.js";
export function checkout(parent, [hardware, printer, pad], screens, groceries) {
  screens[0] = beforeSale(screens);
  const { b, r, put, done } = batch(parent);
  const light = station(parent, hardware);
  thermal(parent, printer);
  const terminal = pinpad(parent, pad);
  terminal.position.set(-3.76, 0, -0.32);
  terminal.rotation.y = Math.PI;
  const display = decal(parent, screens[0], 3.2, 1.8, 0, 1.55, 0.005);
  add(parent, makeBag(groceries), 2.48, 0, -0.16, 0.93, -0.12);
  for (const [x, z, w, h] of [
    [0, 0, 2.7, 1.4],
    [0, 1.12, 1.65, 1.31],
    [-3.76, -0.32, 1.31, 1.74],
    [2.48, -0.16, 2, 1.55],
    [counterPrinter.x, counterPrinter.z, 1.4, 1.19],
  ])
    shade(parent, x, z, w, h, 0.009);
  b(0xbfa481, 0, -0.1075, 0.4, 9, 0.215, 3);
  b(0x183334, 0, -0.25, 0.4, 9.04, 0.07, 3.02);
  b(teal, 0, -1.2, 0.4, 8.7, 1.9, 2.66);
  b(0x222f2f, -2.54, 0, 1.44, 3.58, 0.027, 0.81);
  for (let i = 0; i < 49; i++)
    r(
      0x354141,
      -4.23 + i * 0.071,
      0.012,
      1.44,
      0.065,
      0.773,
      0.065,
      0,
      0,
      pi / 2,
    );
  for (const z of [1.016, 1.87]) b(steel, -2.54, 0.026, z, 3.54, 0.046, 0.037);
  b(0x325954, 0, -4.38, 0, 85, 0.16, 55);
  b(0x08332e, 0, 1, -4, 82, 28, 0.19);
  b(0x12433d, 12, 1, 4, 0.19, 28, 16);
  for (let i = 0; i < 34; i++)
    b(0x165046, 11.83, 1, -3.8 + i * 0.34, 0.155, 19, 0.25);
  b(0x07312e, 0, -4.08, -3.65, 48, 0.42, 0.19);
  put("light", 0xf7c691, 0, -3.858, -3.644, 48, 0.035, 0.19);
  shade(parent, -2.25, -2.34, 4.4, 2.65, -4.29);
  const feet = shade(parent, 1.13, 3.39, 4.55, 2.96, -4.29);
  for (let i = -32; i <= 35; i++)
    b(i % 3 ? 0x114d43 : 0x16473f, i * 0.34, 1.4, -3.8, 0.249, 25, 0.152);
  for (let i = -4; i < 5; i++)
    put("light", 0xffbe71, i * 2.32 + 0.45, 3.3, -3.63, 0.032, 1.93, 0.03);
  done();
  const setScreen = (map) => {
    display.material.map = map;
  };
  return {
    display,
    terminal,
    setScreen,
    update(p) {
      feet.position.x =
        1.13 +
        1.91 * T.MathUtils.smoothstep(p, 3.38, 4.38) -
        0.45 * T.MathUtils.smoothstep(p, 4.49, 4.85);
      light(p);
      const active = p >= 3.93;
      if (p < 5.55) setScreen(screens[Number(active)]);
    },
  };
}
