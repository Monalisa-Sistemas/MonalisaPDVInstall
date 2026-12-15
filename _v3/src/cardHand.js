import * as T from "three";

// Millimetres in the card's tangent plane. The printed face sits at Z=.87
// and the back at Z=-.2. The thumb and index touch opposite sides of the edge.
export function cardHand(card) {
  const skin = new T.Color(0xe0a17e);
  const strap = new T.Color(0x183939);
  const positions = [],
    colors = [],
    faces = [];
  function vertex(x, y, z, tint) {
    positions.push(x, y, z);
    colors.push(tint.r, tint.g, tint.b);
    return positions.length / 3 - 1;
  }
  // Loft an asymmetric cross section through the phalanges, thenar and wrist.
  // One common surface across the thumb and carpus, with the cuff inlaid.
  function loft(rows, sides = 24) {
    const rings = [];
    for (let i = 0; i < rows.length; i++) {
      const [x, y, z, w, h, shade = 1, band = false] = rows[i];
      const ring = [];
      for (let j = 0; j < sides; j++) {
        const a = (j * 2 * Math.PI) / sides;
        const tint = (band ? strap : skin)
          .clone()
          .multiplyScalar(shade * (0.9 + 0.1 * Math.sin(a)));
        const palm =
          T.MathUtils.smoothstep(x, 43, 62) *
          (1 - T.MathUtils.smoothstep(x, 94, 124));
        const side = Math.cos(a),
          depth = Math.sin(a);
        // Flatten the carpus toward the back and model the thenar pad as
        // an asymmetric ridge from the thumb joint into the wrist.
        const pad =
          Math.exp(-(((side - 0.37) / 0.47) ** 2)) * Math.max(0, depth) * palm;
        const hollow =
          Math.exp(-(((side + 0.24) / 0.22) ** 2)) * Math.max(0, depth) * palm;
        const profile =
          Math.sign(depth) * Math.pow(Math.abs(depth), 1 - 0.34 * palm);
        tint.multiplyScalar(1 + 0.04 * pad - 0.128 * hollow);
        ring.push(
          vertex(
            x,
            y + w * side,
            z + h * profile + pad * 2.3 - hollow * 0.68,
            tint,
          ),
        );
      }
      if (i)
        for (let j = 0; j < sides; j++) {
          const a = rings[i - 1],
            k = (j + 1) % sides;
          faces.push(a[j], a[k], ring[j], a[k], ring[k], ring[j]);
        }
      rings.push(ring);
    }
  }

  // The fingertip rests on the foil-free lower part of the card. A flatter
  // pad toward the centre gradually turns into the arched base of the thumb.
  const thumb = [
    [10, -10, 7, 0.16, 0.14],
    [10.6, -10, 7, 3, 2.9],
    [12, -10, 7.1, 5.4, 4.4],
    [14, -10, 7.4, 7, 5.9],
    [17, -10, 7.7, 8.4, 6.76],
    [21, -10.4, 8, 8.95, 7.08],
    [25, -10.9, 8.4, 9, 7.46],
    [29, -11.55, 8.85, 8.55, 7.55],
    [31, -11.98, 9.08, 8.62, 7.65, 0.97],
    [33, -12.31, 9.57, 8.93, 8.05],
    [35, -12.62, 10.2, 9.37, 8.47],
    [37, -13.12, 10.69, 9.43, 8.72],
    [40, -13.93, 11.1, 9.19, 8.66],
    [43.25, -15.15, 11.35, 9.27, 8.91],
    [46, -16.23, 11.4, 9.6, 9.11],
    [48, -17.32, 10.42, 10.16, 10.21],
    [49.4, -18.06, 8.23, 10.72, 12.37],
    [50.2, -18.9, 5.08, 11.6, 15.72],
    [51.2, -19.65, 1.97, 12.9, 18.96],
    [53, -20.7, 0.61, 14.46, 20.17],
    [56, -21.65, 0.26, 16.45, 20.43],
    [60, -22.6, 0.14, 18.66, 20.32],
    [64, -23.22, 0.06, 20.25, 20.25],
    [70, -25.62, 0.04, 22.74, 19.89],
    [77, -28.8, 0.08, 25.07, 19.23],
    [85, -32.85, 0.36, 26.74, 18.72],
    [93, -36.37, 0.82, 26.24, 18.34],
    [102, -40.63, 1.57, 25.13, 18.63],
    [109, -43.11, 1.79, 24.98, 18.64],
    [116, -45.13, 1.68, 26.28, 19.31],
    [123, -46.61, 1.51, 27.49, 20.16],
    [128, -47.8, 1.6, 28, 20.6],
    [128.1, -47.84, 1.6, 28.1, 20.7, 0.96, true],
    [129, -48.2, 1.6, 29.7, 22.3, 1, true],
    [130, -48.6, 1.6, 30, 22.6, 1, true],
    [145, -54.6, 2, 30.5, 23.1, 1, true],
    [146, -55, 2.1, 30.1, 22.7, 1, true],
    [146.9, -55.36, 2.1, 28.9, 21.5, 0.96, true],
    [147, -55.4, 2.1, 28.9, 21.5],
    [162, -61.4, 2.9, 30.5, 23.3],
    [206, -79, 6.7, 35.2, 28.9],
    [330, -128.6, 20.3, 47, 40],
    [490, -192.6, 38, 48, 41],
  ];
  loft(thumb, 36);
  // The nail follows the very same cross-section as the thumb, with a
  // narrow ivory free edge, an unobtrusive pink bed and a soft lunula.
  const bed = new T.Color(0xd99382),
    tip = new T.Color(0xffddc9);
  const nails = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      x = 13.8 + 13.65 * t;
    const j = thumb.findIndex((r) => r[0] >= x);
    const b = thumb[j],
      a = thumb[j - 1];
    const [, y, z, w, h] = a.map((v, k) =>
      T.MathUtils.lerp(v, b[k], (x - a[0]) / (b[0] - a[0])),
    );
    const ring = [];
    const radius = 5.8 * Math.pow(Math.max(0.0001, 1 - (2 * t - 1) ** 4), 0.46);
    for (let k = 0; k <= 14; k++) {
      const v = k / 7 - 1,
        dy = radius * v;
      const shade = bed
        .clone()
        .lerp(
          tip,
          0.84 * (1 - T.MathUtils.smoothstep(t, 0.037, 0.12)) +
            0.21 * T.MathUtils.smoothstep(t, 0.8, 0.96),
        );
      ring.push(
        vertex(
          x,
          y + dy,
          z +
            h * Math.sqrt(1 - (dy / w) ** 2) +
            0.18 +
            0.37 * (1 - v * v) * Math.sin(Math.PI * t),
          shade,
        ),
      );
      if (i && k) {
        const prev = nails[i - 1];
        faces.push(
          prev[k - 1],
          ring[k - 1],
          prev[k],
          ring[k - 1],
          ring[k],
          prev[k],
        );
      }
    }
    nails.push(ring);
  }

  // Finger pads contact the reverse of the card. Progressively curl the
  // remaining fingers into the palm so their silhouettes stay distinct.
  for (let i = 0; i < 4; i++) {
    const x0 = [7, 10, 18, 30][i],
      y0 = [1, -12, -25.5, -39.1][i];
    const r = [6.85, 7.1, 6.56, 5.84][i];
    const z0 = -r - 0.34 - i * 1.2;
    loft(
      [
        [x0, y0, z0, 0.1, 0.1, 0.81],
        [x0 + 1, y0, z0, r * 0.58, r * 0.56, 0.83],
        [x0 + 3, y0, z0, r * 0.85, r * 0.83, 0.87],
        [x0 + 6, y0, z0, r, r, 0.88],
        [x0 + 12, y0 - 1, z0 - 0.3, r, r, 0.89],
        [x0 + 16, y0 - 1.7, z0 - 1.3, r * 0.94, r * 0.94, 0.91],
        [x0 + 23, y0 - 2.3, z0 - 4, r * 1.06, r, 0.99],
        [x0 + 32, y0 - 4.6, z0 - 6.4, r * 0.94, r * 0.96, 0.88],
        [x0 + 39, y0 - 5, z0 - 8.3, r * 1.02, r, 0.93],
        [x0 + 46, y0 - 6, z0 - 8.5, r * 1.12, r * 1.06, 0.92],
        [x0 + 53, y0 - 8, z0 - 6.5, r * 1.22, r * 1.12, 0.91],
        [x0 + 62, y0 - 11, z0 - 3, r * 1.12, r * 1.16, 0.9],
      ],
      16,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const hand = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.77 }),
  );
  hand.name = "Cliente · pagamento";
  hand.scale.setScalar(1.28 / 85.6);
  card.add(hand);
}
