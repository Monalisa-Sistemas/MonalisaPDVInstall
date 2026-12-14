import { fitType } from "./type.js";
import * as T from "three";

// Cylindrical wrap, with the seam and illustrative barcode opposite the front.
let sharedLabel;
function wrap() {
  if (sharedLabel) return sharedLabel;
  const label = document.createElement("canvas");
  label.width = 1024;
  label.height = 1024;
  const c = label.getContext("2d");
  c.scale(0.5, 0.5);
  c.fillStyle = "#101112";
  c.fillRect(0, 0, 2048, 2048);
  let seed = 37;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 7000; i++) {
    c.fillStyle = "rgba(255,255,255," + rand() * 0.09 + ")";
    c.fillRect(rand() * 2048, rand() * 2048, rand() * 7, rand() * 5);
  }
  const green = c.createLinearGradient(0, 200, 0, 1200);
  green.addColorStop(0, "#5d9e02");
  green.addColorStop(0.4, "#adff00");
  green.addColorStop(1, "#6fb60d");
  c.fillStyle = green;
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(757 + i * 196, 184 + i * 29);
    c.beginPath();
    c.moveTo(-40, 0);
    for (let k = 0; k < 22; k++)
      c.lineTo(-52 + rand() * 35 + k * 6, 24 + 41 * k);
    c.lineTo(90, 1030 - i * 54);
    for (let k = 21; k >= 0; k--)
      c.lineTo(104 + rand() * 35 + k * 4 - k * k * 0.36, 56 + 40 * k);
    c.lineTo(120, 26);
    c.lineTo(45, 80);
    c.lineTo(32, 36);
    c.lineTo(0, 58);
    c.closePath();
    c.fill();
    c.restore();
  }
  c.textAlign = "center";
  function print(str, y, size, color, width = 770) {
    c.save();
    c.translate(1024, y);
    c.scale(1, (2 * Math.PI * 0.235) / 0.954);
    c.fillStyle = color;
    fitType(c, str, size, width, 900, "Georgia,serif");
    c.fillText(str, 0, 0);
    c.restore();
  }
  print("MONSTER", 1470, 157, "#f8faf7");
  print("E N E R G Y", 1600, 85, "#98e111", 620);
  print("ENERGÉTICO", 1820, 40, "#ccc");
  print("473 ml", 1940, 54, "#f6f6f6");
  c.fillStyle = "#eee";
  c.fillRect(110, 1200, 366, 500);
  c.fillStyle = "#181818";
  for (let i = 134; i < 450; i += 5 + rand() * 6)
    c.fillRect(i, 1228, 2 + rand() * 5, 440);
  for (let i = 0; i < 35; i++)
    c.fillRect(1450, 420 + 30 * i, 290 + rand() * 130, 9);
  const tex = new T.CanvasTexture(label);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  sharedLabel = tex;
  return tex;
}
const sides = 80;
export function can() {
  const body = new T.Group();
  const metal = new T.MeshStandardMaterial({
    metalness: 0.86,
    roughness: 0.28,
    color: 0xdde1e0,
  });
  const tab = new T.MeshStandardMaterial({
    metalness: 0.48,
    roughness: 0.27,
    color: 0x8ac511,
  });
  const dark = new T.MeshStandardMaterial({
    metalness: 0.56,
    roughness: 0.39,
    color: 0x19191b,
  });
  function add(geometry, material, y) {
    const part = new T.Mesh(geometry, material);
    body.add(part);
    part.position.y = y;
    return part;
  }
  const shell = add(
    new T.CylinderGeometry(0.235, 0.235, 0.954, sides, 1, true),
    new T.MeshStandardMaterial({
      map: wrap(),
      metalness: 0.32,
      roughness: 0.32,
    }),
    0.568,
  );
  shell.rotation.y = Math.PI;
  add(new T.CylinderGeometry(0.235, 0.187, 0.08, sides), dark, 0.052);
  add(new T.CylinderGeometry(0.195, 0.235, 0.094, sides), dark, 1.091);
  add(new T.CylinderGeometry(0.198, 0.198, 0.018, sides), metal, 1.14);
  for (const [r, t, y] of [
    [0.19, 0.012, 0.012],
    [0.196, 0.011, 1.151],
    [0.169, 0.003, 1.15],
  ]) {
    add(new T.TorusGeometry(r, t, 10, sides), metal, y).rotation.x =
      Math.PI / 2;
  }
  const lid = add(new T.TorusGeometry(0.056, 0.004, 8, 48), metal, 1.15);
  lid.rotation.x = Math.PI / 2;
  lid.position.z = 0.084;
  lid.scale.x = 1.38;
  const pull = add(new T.TorusGeometry(0.044, 0.016, 10, 40), tab, 1.167);
  pull.rotation.x = Math.PI / 2;
  pull.scale.y = 1.48;
  pull.position.z = -0.046;
  add(new T.CylinderGeometry(0.02, 0.02, 0.024, 24), metal, 1.165);
  return body;
}
