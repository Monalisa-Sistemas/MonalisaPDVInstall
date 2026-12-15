import { kioskPrinter } from "./thermal.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { texture, decal } from "./parts.js";
import { pinpad } from "./pinpad.js";

let padPrint;
function legend(parent, text, x, y, z, w, h) {
  const map = texture(512, 128, (c) => {
    c.fillStyle = "#f9f6ee";
    c.font = "bold 92px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, 256, 64);
  });
  return decal(parent, map, w, h, x, y, z, 0, {
    transparent: true,
    depthWrite: false,
  });
}
export function makeTotem(gltfScene, initial) {
  const root = gltfScene.clone();

  function assembly(name, scale, x, y) {
    const part = new T.Group();
    const model = root.getObjectByName(name);
    part.add(model);
    root.add(part);
    part.scale.setScalar(scale);
    part.position.set(x, y, 0);
    return part;
  }
  // Rescale around the physical assembly joints, including printed overlays.
  const touch = assembly("Touch", 0.765, 0, 0.337);
  const printer = assembly(
    "Printer",
    kioskPrinter.scale,
    kioskPrinter.x,
    kioskPrinter.y,
  );
  printer.position.z = kioskPrinter.z;
  const reader = assembly("Reader", 1, 0, 0);
  assembly("Tray", 1, 0, 0);
  const terminal = assembly("Terminal", 0.68, 0.12, 0.548);
  const screen = decal(touch, initial, 1.8, 3.2, 0, 3.25, 0.01);
  legend(touch, "Monalisa", 0, 1.539, 0.022, 0.49, 0.1225);
  legend(printer, "CUPOM", -1.589, 1.99, 0.268, 0.476, 0.119);
  const pad = padPrint ? padPrint.clone() : pinpad(terminal, new T.Group());
  if (padPrint) terminal.add(pad);
  else padPrint = pad.clone();
  pad.position.set(1.56, 3.2, -0.06);
  pad.scale.setScalar(0.47);
  pad.rotation.x = 0.48;
  const laser = new T.Mesh(
    mergeGeometries(
      [-0.36, 0, 0.36].map((a) =>
        new T.PlaneGeometry(0.602, 0.009)
          .rotateX(-Math.PI / 2)
          .rotateY(a)
          .translate(0, 1.423, 0.6),
      ),
    ),
    new T.MeshBasicMaterial({ color: 0xff4145, toneMapped: false }),
  );
  laser.visible = false;
  reader.add(laser);
  function setScreen(map) {
    if (!!screen.material.map !== !!map) screen.material.needsUpdate = true;
    screen.material.map = map;
  }
  return { root, screen, pad, laser, setScreen };
}
