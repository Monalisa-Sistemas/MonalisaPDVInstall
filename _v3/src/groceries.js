import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One local print atlas for all five products and the store mark. Keep lettering
// in the physical aspect ratio of each printable area, including the bottle.
export function makeBag(scene) {
  const group = new T.Group();
  const mesh = scene.getObjectByName("Compras");
  mesh.castShadow = true;
  group.add(mesh);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1536;
  const c = canvas.getContext("2d");
  const parts = [];
  function print(i, name, variant, x, y, z, w, h, ink, cylinder = false) {
    const height = (1024 * h) / w;
    c.save();
    c.translate(0, i * 256);
    c.scale(1, 256 / height);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const font = (word, size, baseline, weight = 800) => {
      c.font = weight + " " + size + "px Manrope, Arial, sans-serif";
      const fit = Math.min(size, (size * 978) / c.measureText(word).width);
      c.font = weight + " " + fit + "px Manrope, Arial, sans-serif";
      c.fillText(word, 512, height * baseline);
    };
    if (i === 0) {
      font(name, 241, 0.41);
      c.strokeStyle = ink;
      c.lineWidth = 11;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(186, height * 0.723);
      c.bezierCurveTo(
        315,
        height * 0.91,
        700,
        height * 0.91,
        838,
        height * 0.723,
      );
      c.stroke();
    } else {
      font(name, 253, 0.403);
      font(variant, 91, 0.826, 700);
    }
    c.restore();
    const g = new T.PlaneGeometry(w, h, cylinder ? 18 : 1);
    const { uv, position } = g.attributes;
    for (let j = 0; j < uv.count; j++) {
      uv.setY(j, (5 - i + 0.01 + 0.98 * uv.getY(j)) / 6);
      if (cylinder) {
        const angle = position.getX(j) / 0.16;
        position.setX(j, 0.161 * Math.sin(angle));
        position.setZ(j, 0.161 * Math.cos(angle));
      }
    }
    g.translate(x, y, z);
    parts.push(g);
  }
  print(0, "Monalisa", "", 0, 0.53, 0.425, 1.066, 0.367, "#073d35");
  print(1, "ARROZ", "TIPO 1", -0.406, 1.448, -0.034, 0.297, 0.14, "#fff4dc");
  print(2, "FEIJÃO", "CARIOCA", -0.406, 1.166, 0.351, 0.292, 0.133, "#fff4dc");
  print(3, "LEITE", "INTEGRAL", 0, 1.163, 0.367, 0.284, 0.148, "#fffbeb");
  print(4, "MASSA", "ESPAGUETE", 0.407, 1.524, -0.022, 0.303, 0.15, "#fff3cb");
  print(
    5,
    "ÓLEO",
    "DE SOJA",
    0.408,
    1.137,
    0.19,
    0.256,
    0.145,
    "#214b2a",
    true,
  );
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const labels = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  group.add(labels);
  return group;
}
