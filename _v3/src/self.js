import * as T from "three";
import { selfCustomer } from "./cashier.js";
import { makeTotem } from "./totem.js";
import { selfSale } from "./self-sale.js";
import { packing } from "./packing.js";
import { batch, shade, add } from "./parts.js";
const { smoothstep: ease, clamp } = T.MathUtils;

export async function selfCheckout(root, model, staff, hand, track) {
  const screen = await selfSale();
  const unit = makeTotem(model, screen());
  root.add(unit.root);
  packing(root);
  const customer = add(root, new T.Group());
  const hold = selfCustomer(customer, staff, hand);
  const { b, put, done } = batch(root);
  b(0x447167, 0, -0.91, 0, 45, 0.118, 35);
  // Floor plinth.
  b(0x263b39, 0, -0.79, 0, 2.13, 0.12, 1.04);
  b(0xece8da, 0, -0.37, 0, 1.47, 0.75, 0.78);
  b(0x0a3534, 0, 4, -4.22, 70, 22, 0.15);
  b(0x12433d, -8, 5, 1, 0.12, 16, 11);
  for (let j = 0; j < 42; j++)
    b(0x165046, -7.9, 5, -4 + j * 0.265, 0.1, 16, 0.185);
  // Stop at the rear skirting and rest the strip on top of the side trim.
  const rearEdge = -3.89 + 0.23 / 2;
  const trimCenter = (7 + rearEdge) / 2;
  b(0x083b36, -7.81, 0.15, trimCenter, 0.19, 0.3, 7 - rearEdge);
  put("light", 0xffc98f, -7.78, 0.311, trimCenter, 0.13, 0.022, 7 - rearEdge);
  for (let j = -38; j <= 38; j++) {
    b(j % 5 ? 0x155347 : 0x174439, j * 0.285, 6, -4.06, 0.205, 12, 0.173);
    if (j % 9 === 0)
      put(
        "light",
        0xffbd73,
        j * 0.285 + 0.141,
        3.62,
        -3.997,
        0.022,
        6.8,
        0.047,
      );
  }
  b(0x153c38, 0, 0.15, -3.89, 40, 0.3, 0.23);
  put("light", 0xffc98f, 0, 0.302, -3.88, 38, 0.022, 0.089);
  done(false);
  shade(root, 0, 0.08, 4, 2.89, -0.845);
  shade(customer, -0.65, 1.7, 2.66, 1.8, -0.843);
  let enter = 0,
    sideStep = 0;
  return {
    screen,
    display: unit.screen,
    terminal: unit.pad,
    setScreen: unit.setScreen,
    serve(p, product) {
      if (!customer.visible) return;
      // Coordinates are local to the customer when she approaches the reader.
      product.position.x -= customer.position.x;
      hold(p, product, enter, sideStep);
      product.position.x += customer.position.x;
    },
    update(p, m, ratio) {
      if (p < 9.55) unit.setScreen(screen(p >= 7.945 ? 10 : 9));
      unit.laser.visible = p >= 7.77 && p < 8.09;
      const a = m ? 0 : 0.166,
        o = m ? -0.112 : 0;
      enter = 1;
      sideStep = ease(p, 7.97, 8.48);
      customer.visible = true;
      customer.position.x = 1.93 * sideStep;
      const can = track(p, [
        [2.2, -0.42, 1.815, 0.772, 0.5],
        [5.42, -0.42, 1.82, 0.776, 0.5],
        [7.08, -0.45, 1.82, 0.759, 0.5],
        [7.45, -0.49, 1.71, 0.69, 0.5],
        [7.64, -0.425, 1.63, 0.66, 0.5],
        [7.945, 0, 1.54, 0.6, 0.5],
        [8.155, 0.55, 2.09, 0.61, 0.5],
        [8.33, 1.46, 2.08, 0.63, 0.49],
        [8.405, 1.73, 2.1, 0.55, 0.48],
        [8.47, 1.75, 2.06, 0.32, 0.47],
        [8.59, 1.75, 1.618, 0.278, 0.47],
        [8.68, 1.75, 1.256, 0.278, 0.435],
      ]);
      const shot = track(p, [
        [2.2, 2.87, 3.06, 6.84, 0, 2.24, 0.2, m ? 74 : 44, a, o],
        [3, 6.36, 2.99, 5.21, 0, 1.76, 1, m ? 84 : 53, a * 0.66, o],
        [3.47, 3.91, 2.8, 4.59, 0, 2.16, 0.12, m ? 77 : 48, a, o],
        [4, 1.42, 2.84, 3.87, 0, 2.82, 0, m ? 73 : 47, a, o],
        [4.56, 1.89, 2.41, 3.24, 1.13, 1.83, 0.38, m ? 74 : 50, a, o],
        [5, 2.47, 2.35, 2.62, 1.39, 1.61, 0.4, m ? 73 : 41, a, o],
        [5.56, 5.17, 2.87, 6.08, -0.52, 1.96, 0.57, m ? 80 : 53, a * 0.65, o],
        [6, 4.15, 2.74, 3.13, -0.29, 1.95, 1, m ? 79 : 45, a * 0.66, o],
        [6.61, 5.67, 2.45, 4.86, -0.4, 1.62, 1.13, m ? 84 : 56, a * 0.68, o],
        [7.02, 6.4, 2.82, 4.75, 0, 1.66, 1, m ? 82 : 54, a * 0.66, o],
        [7.43, 5.9, 2.82, 4.33, 0, 1.82, 1, m ? 78 : 53, a * 0.74, o],
        [7.62, 3.93, 2.58, 2.91, 0, 2.16, 1, m ? 68 : 44, a * 0.7, o],
        [7.945, 1.93, 2.29, 1.49, 0.1, 1.77, 0.6, m ? 69 : 43, a * 0.84, o],
        [8.13, 2.56, 2.69, 1.27, 0.49, 2.07, 0.77, m ? 70 : 47, a * 0.85, o],
        [8.34, 3.51, 2.89, 1.22, 1.48, 2.2, 0.39, m ? 70 : 44, a, o],
        [8.56, 3.51, 2.77, 1.21, 1.75, 1.92, 0.31, m ? 69 : 43, a, o],
        [8.72, 3.16, 2.43, 0.79, 1.7, 1.76, 0.32, m ? 70 : 46, a, o],
        // Clear the customer's arm as the camera leaves the bag for the display.
        [8.84, 1.72, 3.45, 1.03, 0.67, 2.37, 0.11, m ? 78 : 68, a, o],
        [8.91, -0.22, 2.84, 1.56, 0, 2.81, 0, m ? 86 : 72, a, o],
        [9, -0.26, 2.85, 3.87, 0, 2.82, 0, m ? 74 : 49, a, o],
        [10, -0.22, 2.85, 3.87, 0, 2.82, 0, m ? 74 : 49, a, o],
        [10.42, -0.18, 2.85, 3.87, 0, 2.82, 0, m ? 74 : 49, a, o],
        [10.71, 0.13, 3.24, 1.37, 0.56, 2.86, 0.02, m ? 74 : 54, a, o],
        [11, 1.41, 3.63, 1.13, 1.22, 2.83, 0.02, m ? 71 : 42, a, o],
        [12, 1.22, 3.57, 1.09, 1.2, 2.83, 0.02, m ? 68 : 41, a, o],
        [12.4, 1.16, 3.54, 1.07, 1.2, 2.83, 0.02, m ? 68 : 41, a, o],
        [12.57, 0.14, 3.18, 1.2, 0.39, 2.65, 0.02, m ? 75 : 54, a, o],
        [12.72, 0.13, 2.91, 3.26, -0.55, 2.06, 0.03, m ? 72 : 51, a, o],
        [13, -1.89, 1.71, 1.87, -1.12, 1.49, 0.23, m ? 77 : 46, a, o],
        [13.43, -1.78, 1.58, 1.72, -1.12, 1.49, 0.23, m ? 74 : 46, a, o],
        [14, -3.95, 2.66, 8.86, 0, 1.69, 0.08, m ? 78 : 43, a, o],
      ]);
      return { shot, can, visible: true };
    },
  };
}
