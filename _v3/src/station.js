import * as T from "three";
import { add, texture, decal, pi } from "./parts.js";

// Keyboard and mouse have a common base plane in the Blender master.
export function station(parent, model) {
  model.updateMatrixWorld(true);
  const key = model.getObjectByName("Tecla"),
    bar = model.getObjectByName("Barra");
  const caps = new T.InstancedMesh(
    key.geometry,
    new T.MeshStandardMaterial({ roughness: 0.52 }),
    89,
  );
  let index = 0;
  const rows = [
    "Esc 1 2 3 4 5 6 7 8 9 0 - = ← Del / * - +",
    "Tab Q W E R T Y U I O P [ ] ~ ↑ 7 8 9 .",
    "Caps A S D F G H J K L Ç ' ^ ↵ ↓ 4 5 6 +",
    "⇧ Z X C V B N M , . / ⇧ ← ↑ → 1 2 3 -",
    "Ctrl Alt Fn _ _ _ _ _ _ Alt Ctrl ← ↓ → Ins 0 , ← ↵",
  ];
  const labels = texture(2048, 512, (ctx, w, h) => {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    rows.forEach((line, j) =>
      line.split(" ").forEach((name, i) => {
        if (name === "_") return;
        const x = -0.875 + i * 0.085 + (i >= 15 ? 0.036 : 0),
          z = 0.319 + j * 0.077;
        const matrix = new T.Matrix4()
          .makeTranslation(x, 0.096, z)
          .multiply(key.matrixWorld);
        caps.setMatrixAt(index, matrix);
        caps.setColorAt(
          index++,
          new T.Color(
            name === "↵" ? 0xf97730 : j === 0 || i > 14 ? 0x344243 : 0x465153,
          ),
        );
        ctx.fillStyle = "#fffbef";
        ctx.font = "650 " + (name.length > 1 ? 23 : 32) + "px Manrope,Arial";
        ctx.fillText(
          name,
          ((x + 0.098 + 0.85) * w) / 1.7,
          ((z - 0.475 + 0.2125) * h) / 0.425,
        );
      }),
    );
  });
  caps.count = index;
  key.visible = false;
  bar.position.add(new T.Vector3(-0.4075, 0.096, 0.627));
  parent.add(model, caps);
  const legend = decal(parent, labels, 1.7, 0.425, -0.098, 0.119, 0.475, 0, {
    transparent: true,
    depthWrite: false,
  });
  legend.rotation.x = -pi / 2;
  decal(
    parent,
    texture(512, 72, (c) => {
      c.fillStyle = "#c7cecb";
      c.font = "700 58px Manrope, Arial";
      c.textAlign = "center";
      c.fillText("Monalisa", 256, 58);
    }),
    0.38,
    0.053,
    0,
    0.559,
    0.011,
    0,
    { transparent: true, depthWrite: false },
  );
  const status = new T.Mesh(
    new T.BoxGeometry(0.11, 0.004, 0.016),
    new T.MeshBasicMaterial({ color: 0x79e6bd, toneMapped: false }),
  );
  add(parent, status, 0.337, 0.157, 1.462);
  const glass = texture(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 330, 212);
    g.addColorStop(0, "#7fabce50");
    g.addColorStop(0.39, "#c7ebff16");
    g.addColorStop(0.396, "#edf8ff37");
    g.addColorStop(0.48, "#b8d9fb0a");
    g.addColorStop(0.75, "#98aece04");
    g.addColorStop(1, "#363f4e7d");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#ff473b";
    c.shadowColor = "#ff234a";
    c.shadowBlur = 13;
    for (const y of [67, 189]) c.fillRect(50, y, 412, 2);
  });
  const face = decal(parent, glass, 0.836, 0.514, 0, 0.161, 1.12, 0, {
    transparent: true,
    depthWrite: false,
  });
  face.rotation.x = -pi / 2;
  const led = add(parent, status.clone(), 1.47, 0.563, 0.012);
  led.scale.set(0.47, 2, 0.35);
  face.material.opacity = 0.83;
  return (p) => {
    const reading =
      T.MathUtils.smoothstep(p, 3.82, 3.93) -
      T.MathUtils.smoothstep(p, 3.93, 4.09);
    face.material.opacity = 0.78 + reading * 0.22;
    status.material.color.setHex(p >= 3.93 ? 0x66ffbb : 0x9dc5cc);
  };
}
