import { add } from "./parts.js";

// The housing, decal and paper outlet share a single model transform.
// Mount the smaller self printer by its right bracket, not its centre.
export const counterPrinter = { x: -2.52, y: 0, z: 0.375, scale: 0.385 };
export const kioskPrinter = {
  x: -0.798 + 0.871 * 0.49,
  y: 1.914 - 1.89 * 0.49,
  z: -0.055,
  scale: 0.49,
};
export function feedOrigin(self) {
  const { x, y, z, scale } = self ? kioskPrinter : counterPrinter;
  return self
    ? [x - 1.53 * scale, y + 1.76 * scale, z + 0.189 * scale]
    : [x, y + 0.806 * scale, z + 1.087 * scale];
}

export function thermal(parent, gltfScene) {
  const { x, y, z, scale } = counterPrinter;
  return add(parent, gltfScene, x, y, z, scale);
}
