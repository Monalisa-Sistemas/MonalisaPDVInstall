import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { add, texture } from "./parts.js";

// Local dimensions in Blender model space, before the counter scale.
// Use a shared print atlas for the display, the NFC mark and all 15 keys.
export function pinpad(parent, gltfScene) {
  const terminal = add(parent, gltfScene, 1.62, 0, 1.03, 0.58);
  const quads = [];
  const map = texture(1024, 1664, (c, W, H) => {
    function label(x, y, z, w, d, u, v) {
      const pw = Math.round(w * 1024),
        ph = Math.round(d * 1024);
      const quad = new T.PlaneGeometry(w, d);
      const { uv } = quad.attributes;
      for (let i = 0; i < 4; i++) {
        uv.setXY(
          i,
          (u + uv.getX(i) * pw) / W,
          1 - (v + (1 - uv.getY(i)) * ph) / H,
        );
      }
      quad.rotateX(-Math.PI / 2);
      quad.translate(x, y, z);
      quads.push(quad);
      c.setTransform(1, 0, 0, 1, u + pw * 0.5, v + ph * 0.5);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = c.lineCap = "round";
    }
    function text(txt, y, size, col, x = 0, weight = 700) {
      c.fillStyle = col;
      c.font = weight + " " + size + "px Manrope, Arial, sans-serif";
      c.fillText(txt, x, y);
    }
    function stroke(points, color, width) {
      c.beginPath();
      for (const [a, b] of points) c.lineTo(a, b);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    }
    const white = "#fffaf1",
      mint = "#79e6bd",
      dim = "#acbdb9",
      ink = "#102022";
    label(0, 0.393, -0.52, 0.994, 0.693, 0, 0);
    const grad = c.createLinearGradient(-510, -340, 510, 340);
    grad.addColorStop(0, "#19504c");
    grad.addColorStop(0.47, "#0c3432");
    grad.addColorStop(1, "#081d20");
    c.fillStyle = grad;
    c.beginPath();
    c.roundRect(-508, -354, 1016, 708, 30);
    c.fill();
    text("Monalisa", 0, 169, white, 0, 800);
    text("P  D  V", 140, 42, mint, 0, 800);
    text("Terminal 01", -265, 40, dim, -335, 600);
    text("Conectado", -265, 40, mint, 344, 600);
    c.fillStyle = mint;
    c.beginPath();
    c.arc(211, -265, 11, 0, 2 * Math.PI);
    c.fill();
    stroke(
      [
        [-451, -211],
        [451, -211],
      ],
      "#42807a",
      3,
    );
    text("Em espera", 277, 40, dim, 0, 600);
    const glare = c.createLinearGradient(-190, -260, 140, 80);
    glare.addColorStop(0, "#ffffff00");
    glare.addColorStop(0.49, "#ffffff0f");
    glare.addColorStop(0.5, "#ffffff02");
    glare.addColorStop(1, "#ffffff00");
    c.fillStyle = glare;
    c.fillRect(-499, -342, 998, 684);
    label(0, 0.385, -0.038, 0.96, 0.128, 0, 720);
    text("Monalisa", 3, 60, dim, -328, 800);
    for (let i = 0; i < 4; i++) {
      const r = 24 + 18 * i;
      c.beginPath();
      c.arc(364, 0, r, -0.68, 0.68);
      c.strokeStyle = white;
      c.lineWidth = 7;
      c.stroke();
    }
    const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
    const abc = [
      "",
      "ABC",
      "DEF",
      "GHI",
      "JKL",
      "MNO",
      "PQRS",
      "TUV",
      "WXYZ",
      "",
      "+",
      "",
    ];
    for (let i = 0; i < 15; i++) {
      const col = i % 3,
        row = Math.floor(i / 3);
      label(
        (col - 1) * 0.346,
        0.415,
        0.153 + 0.185 * row,
        0.257,
        0.124,
        col * 320,
        860 + row * 144,
      );
      if (i < 12) {
        text(digits[i], abc[i] ? -14 : 4, 80, white);
        if (abc[i]) text(abc[i], 39, 27, "#d6e3df", 0, 600);
      } else {
        const color = i === 13 ? ink : white;
        if (i === 12) {
          stroke(
            [
              [-20, -46],
              [20, -6],
            ],
            color,
            11,
          );
          stroke(
            [
              [20, -46],
              [-20, -6],
            ],
            color,
            11,
          );
        }
        if (i === 13)
          stroke(
            [
              [-14, -46],
              [-36, -25],
              [-14, -4],
              [-36, -25],
              [33, -25],
            ],
            color,
            10,
          );
        if (i === 14)
          stroke(
            [
              [-26, -25],
              [-9, -7],
              [28, -45],
            ],
            color,
            12,
          );
        text(["CANCELA", "CORRIGE", "CONFIRMA"][col], 32, 32, color, 0, 800);
      }
    }
  });
  const labels = new T.Mesh(
    mergeGeometries(quads),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  terminal.add(labels);
  return terminal;
}
