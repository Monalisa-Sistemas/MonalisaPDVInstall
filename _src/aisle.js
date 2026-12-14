import * as T from "three";

// Three printed end panels on one atlas, shared by both stories.
export function aislePanels(scene, positions) {
  const sheet = document.createElement("canvas");
  sheet.width = 768;
  sheet.height = 640;
  const c = sheet.getContext("2d");
  const colors = ["#ffae48", "#88d9bc", "#fc875c"];
  const ink = "#113e38",
    paper = "#fff6d7";
  const geo = new T.BufferGeometry();
  const corners = [],
    uv = [],
    indices = [];
  positions.forEach(([x, z], i) => {
    const color = colors[i];
    c.save();
    c.translate(i * 256, 0);
    c.fillStyle = ink;
    c.fillRect(0, 0, 256, 640);
    c.fillStyle = color;
    c.fillRect(22, 13, 212, 7);
    c.font = "800 104px Manrope, sans-serif";
    c.textAlign = "center";
    c.fillText("0" + (i + 1), 128, 142);
    c.fillStyle = paper;
    c.font = "800 34px Manrope, sans-serif";
    c.fillText(["BEBIDAS", "MERCEARIA", "MASSAS"][i], 128, 207);
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(23, 257, 210, 315, 24);
    c.fill();
    c.translate(128, 408);
    c.rotate(-0.21);
    c.lineWidth = 11;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.strokeStyle = ink;
    c.fillStyle = paper;
    const outline = new Path2D(
      [
        "M -32 -100 H 32 V -46 Q 60 -26 60 -5 V 98 H -60 V -5 Q -60 -26 -32 -46 Z",
        "M -57 -92 H 57 Q 48 -56 63 4 L 74 95 H -74 L -63 4 Q -48 -56 -57 -92 Z",
        "M -69 16 A 70 72 0 0 0 69 16 Z",
      ][i],
    );
    c.fill(outline);
    c.stroke(outline);
    c.stroke(
      new Path2D(
        [
          "M -36 -75 H 36 M -55 4 H 55 M -55 62 H 55 M -14 34 H 14",
          "M -52 -65 H 52 M 0 63 V -26 M -27 -11 L 0 15 L 27 -11 M -27 24 L 0 48 L 27 24",
          "M -63 5 Q -36 -59 -17 4 Q 0 -55 19 4 Q 49 -33 63 4 M -6 -13 L 16 -101 M 14 -44 L 52 -93 M -36 93 H 36",
        ][i],
      ),
    );
    c.restore();
    const j = i * 4,
      left = (i * 256 + 1) / 768,
      right = (i * 256 + 255) / 768;
    corners.push(
      x - 0.303,
      0.56,
      z,
      x + 0.303,
      0.56,
      z,
      x + 0.303,
      2.075,
      z,
      x - 0.303,
      2.075,
      z,
    );
    uv.push(left, 0, right, 0, right, 1, left, 1);
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  });
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  scene.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ map, toneMapped: false })),
  );
}
