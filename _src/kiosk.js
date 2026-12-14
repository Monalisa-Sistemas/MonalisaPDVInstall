import { combineParts } from "./graphics.js";
import { fitType } from "./type.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function inscription(parent, label, width, x, y, z) {
  const surface = document.createElement("canvas");
  surface.width = 512;
  surface.height = 128;
  const ink = surface.getContext("2d");
  ink.fillStyle = "#d7e0db";
  ink.textBaseline = "middle";
  ink.textAlign = "center";
  fitType(ink, label, 72, 478, 600);
  ink.fillText(label, 256, 66);

  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(width, width / 4),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  sign.position.set(x, y, z);
  parent.add(sign);
}

export function kiosk(explodable = true) {
  const root = new T.Group();
  root.name = "Totem Monalisa Self Checkout";

  const satin = new T.MeshStandardMaterial({
    color: 0xe4dfd4,
    metalness: 0.26,
    roughness: 0.36,
  });
  const graphite = new T.MeshStandardMaterial({
    color: 0x242b2b,
    metalness: 0.46,
    roughness: 0.41,
  });
  const rubber = new T.MeshStandardMaterial({
    color: 0x111818,
    roughness: 0.77,
  });
  const steel = new T.MeshStandardMaterial({
    color: 0x7d8b88,
    metalness: 0.68,
    roughness: 0.31,
  });
  const glass = new T.MeshPhysicalMaterial({
    color: 0x431b22,
    metalness: 0.18,
    roughness: 0.23,
    clearcoat: 0.85,
    clearcoatRoughness: 0.24,
  });
  const status = new T.MeshStandardMaterial({
    color: 0x78dfb1,
    emissive: 0x41d599,
    emissiveIntensity: 0.9,
    roughness: 0.31,
  });
  const laser = new T.MeshStandardMaterial({
    color: 0xff5c5e,
    emissive: 0xff292e,
    emissiveIntensity: 1.5,
    roughness: 0.32,
  });

  function panel(material, size, position, radius = 0.025, shadow = true) {
    const mesh = new T.Mesh(
      radius <= 0.009
        ? new T.BoxGeometry(...size)
        : new RoundedBoxGeometry(...size, radius < 0.045 ? 1 : 2, radius),
      material,
    );
    mesh.position.set(...position);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    root.add(mesh);
    return mesh;
  }

  // Weighted foot and service panels.
  panel(rubber, [2.36, 0.08, 1.72], [0.11, 0.04, -0.21], 0.035);
  panel(satin, [2.48, 0.15, 1.8], [0.11, 0.14, -0.21], 0.07);
  panel(graphite, [1.31, 1.44, 0.94], [0, 0.88, -0.51], 0.108);
  panel(satin, [1.23, 1.24, 0.25], [0, 0.86, -0.115], 0.07);
  panel(graphite, [0.62, 0.032, 0.025], [0, 1.32, 0.021], 0.008);

  for (const side of [-1, 1]) {
    panel(
      rubber,
      [0.014, 0.94, 0.016],
      [side * 0.536, 0.83, 0.015],
      0.005,
      false,
    );
    panel(
      steel,
      [0.18, 0.021, 0.018],
      [side * 0.36, 0.41, 0.016],
      0.004,
      false,
    );
  }
  // Foot pads, lock and service seam stay fixed when the display separates.
  for (const side of [-1, 1]) {
    panel(
      rubber,
      [0.28, 0.022, 0.24],
      [0.11 + side * 0.895, 0.01, 0.435],
      0.007,
      false,
    );
    panel(
      steel,
      [0.031, 0.13, 0.019],
      [side * 0.554, 1.12, 0.022],
      0.006,
      false,
    );
    for (let i = 0; i < 5; i++)
      panel(
        graphite,
        [0.124, 0.014, 0.009],
        [side * 0.12, 0.43 + i * 0.037, 0.015],
        0.004,
        false,
      );
  }
  panel(steel, [0.37, 0.023, 0.017], [0, 1.315, 0.031], 0.006, false);
  const displayStart = root.children.length;
  // Reinforced portrait housing and graphite face. Leave the +Z face clear for the display.
  panel(graphite, [1.99, 3.59, 0.49], [0, 3.22, -0.44], 0.17);
  panel(satin, [2.16, 3.62, 0.41], [0, 3.21, -0.25], 0.15);
  panel(graphite, [2.01, 3.53, 0.11], [0, 3.21, -0.058], 0.078);
  panel(rubber, [1.85, 3.25, 0.022], [0, 3.25, -0.006], 0.01, false);
  for (const x of [-1.036, 1.036]) {
    panel(status, [0.016, 3.06, 0.015], [x, 3.24, -0.042], 0.007, false);
  }
  panel(status, [0.44, 0.012, 0.013], [0, 4.953, -0.008], 0.005, false);

  // Slim display insert, speaker slots and a status light.
  panel(rubber, [0.34, 0.056, 0.026], [0, 4.929, 0.003], 0.013, false);
  for (let i = 0; i < 5; i++)
    panel(
      steel,
      [0.014, 0.027, 0.008],
      [-0.102 + i * 0.036, 4.929, 0.017],
      0.004,
      false,
    );
  panel(status, [0.044, 0.019, 0.008], [0.106, 4.929, 0.017], 0.006, false);
  const readerStart = root.children.length;
  // Under-screen controls and the scanner deck.
  panel(satin, [2.17, 0.38, 0.52], [0, 1.4, -0.22], 0.079);
  panel(graphite, [1.95, 0.28, 0.055], [0, 1.405, 0.038], 0.046);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++)
      panel(
        rubber,
        [0.019, 0.104, 0.009],
        [side * (0.65 + j * 0.035), 1.413, 0.067],
        0.004,
        false,
      );
    panel(
      status,
      [0.201, 0.012, 0.008],
      [side * 0.755, 1.32, 0.066],
      0.004,
      false,
    );
  }
  inscription(root, "Monalisa", 0.481, 0, 1.492, 0.069);
  panel(satin, [1.05, 0.21, 0.86], [0, 1.28, 0.44], 0.084);
  panel(graphite, [0.92, 0.067, 0.63], [0, 1.37, 0.58], 0.037);
  panel(glass, [0.75, 0.026, 0.44], [0, 1.406, 0.6], 0.024, false).name =
    "Vidro do leitor";
  for (const [index, angle] of [-0.36, 0, 0.36].entries()) {
    const ray = panel(
      laser,
      [0.56, 0.007, 0.008],
      [0, 1.423, 0.6],
      0.003,
      false,
    );
    ray.rotation.y = angle;
    ray.name = "Laser " + (index + 1);
  }

  for (const side of [-1, 1]) {
    panel(
      steel,
      [0.019, 0.008, 0.375],
      [side * 0.414, 1.406, 0.591],
      0.005,
      false,
    );
    panel(
      status,
      [0.04, 0.009, 0.018],
      [side * 0.362, 1.407, 0.853],
      0.003,
      false,
    );
  }
  const printerStart = root.children.length;
  // Side-mounted thermal printer. The paper emerges in +Z through an open slot.
  const exit = new T.Group();
  exit.name = "Saída do cupom";
  exit.position.set(-1.53, 1.76, 0.26);
  root.add(exit);

  const printerX = exit.position.x;
  panel(graphite, [0.65, 0.3, 0.36], [-1.02, 1.67, -0.39], 0.062);
  panel(satin, [1.13, 0.64, 0.63], [printerX, 1.76, -0.204], 0.083);
  panel(rubber, [0.96, 0.245, 0.04], [printerX, 1.76, 0.121], 0.018, false);
  panel(graphite, [1.04, 0.214, 0.144], [printerX, 1.909, 0.188], 0.032);
  panel(graphite, [1.04, 0.214, 0.144], [printerX, 1.611, 0.188], 0.032);
  for (const x of [printerX - 0.49, printerX + 0.49]) {
    panel(graphite, [0.08, 0.115, 0.142], [x, 1.76, 0.189], 0.012);
  }

  const roller = new T.Mesh(
    new T.CylinderGeometry(0.02, 0.02, 0.86, 12),
    steel,
  );
  roller.rotation.z = Math.PI / 2;
  roller.position.set(printerX, 1.737, 0.17);
  roller.name = "Rolete da impressora";
  root.add(roller);
  panel(steel, [0.92, 0.022, 0.054], [printerX, 1.709, 0.239], 0.009, false);
  panel(steel, [0.92, 0.017, 0.049], [printerX, 1.814, 0.24], 0.007, false);
  const teeth = new T.Shape();
  const edgeStart = -0.44;
  const toothWidth = 0.04;
  teeth.moveTo(edgeStart, 0);
  for (let tooth = 0; tooth < 22; tooth++) {
    teeth.lineTo(edgeStart + (tooth + 0.5) * toothWidth, -0.01);
    teeth.lineTo(edgeStart + (tooth + 1) * toothWidth, 0);
  }
  teeth.lineTo(0.44, 0.016);
  teeth.lineTo(edgeStart, 0.016);
  teeth.closePath();
  const cutter = new T.Mesh(
    new T.ExtrudeGeometry(teeth, { depth: 0.008, bevelEnabled: false }),
    steel,
  );
  cutter.position.set(printerX, 1.814, 0.256);
  cutter.name = "Serrilha da impressora";
  root.add(cutter);
  panel(status, [0.082, 0.031, 0.012], [-1.18, 1.94, 0.264], 0.006, false);
  inscription(root, "CUPOM", 0.42, -1.58, 1.931, 0.263);

  const trayStart = root.children.length;
  // The right-hand tray, with its scale platform and the support for a pin pad.
  panel(graphite, [1.06, 0.16, 0.79], [1.04, 1.04, 0.19], 0.068);
  panel(satin, [1.23, 0.13, 0.97], [1.43, 1.14, 0.4], 0.061);
  panel(steel, [1.1, 0.038, 0.83], [1.43, 1.22, 0.4], 0.032);
  for (const x of [1.02, 1.84]) {
    panel(graphite, [0.013, 0.005, 0.67], [x, 1.241, 0.4], 0.002, false);
  }
  for (const x of [1.074, 1.78])
    panel(rubber, [0.133, 0.012, 0.012], [x, 1.14, 0.885], 0.003, false);
  panel(status, [0.13, 0.014, 0.012], [1.43, 1.14, 0.886], 0.003, false);
  panel(graphite, [0.51, 0.11, 0.33], [1.2, 3.02, -0.18], 0.043);
  panel(graphite, [0.16, 0.18, 0.18], [1.37, 3.12, -0.18], 0.062);
  panel(rubber, [0.43, 0.038, 0.53], [1.35, 3.182, -0.14], 0.017);

  const rearStart = root.children.length;
  // Recessed vents and fasteners catch light when the camera moves behind the display.
  panel(rubber, [1.45, 0.7, 0.031], [0, 3.72, -0.686], 0.058);
  for (let row = 0; row < 8; row++) {
    panel(
      graphite,
      [1.19, 0.023, 0.021],
      [0, 3.46 + row * 0.075, -0.708],
      0.006,
      false,
    );
  }
  const screwHead = new T.CylinderGeometry(0.024, 0.024, 0.014, 12);
  for (const x of [-0.78, 0.78]) {
    for (const y of [1.78, 4.77]) {
      const screw = new T.Mesh(screwHead, steel);
      screw.position.set(x, y, -0.687);
      screw.rotation.x = Math.PI / 2;
      root.add(screw);
      panel(rubber, [0.033, 0.005, 0.006], [x, y, -0.696], 0.002, false);
    }
  }
  inscription(root, "Monalisa", 0.75, 0, 0.99, 0.019);
  if (!explodable) return combineParts(root);
  for (const [i, part] of root.children.entries()) {
    if (i >= printerStart && i < trayStart)
      part.userData.offset = [-1.25, 0.26, 0];
    if (i >= readerStart && i < printerStart)
      part.userData.offset = [0, -0.16, 1.5];
    if (
      (i >= displayStart && i < readerStart) ||
      (i >= rearStart && part.position.y > 1.6)
    )
      part.userData.offset = [0, 0.92, -0.12];
    if (i >= trayStart && i < rearStart) part.userData.offset = [1, 0, 0];
  }
  return combineParts(root);
}
