import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Local +Z faces forward. Bake each pose into a single draw call.
const cloth = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.84,
});
const up = new T.Vector3(0, 1, 0);
const point = (a) => new T.Vector3(...a);
// Each leg opens into half the waistband. Both seams meet at x=0, front and back.
function trouserPanel(side, knee) {
  const positions = [],
    indices = [],
    segments = 16;
  // Height, outside width, depth, seam opening, fraction of the knee offset.
  const rows = [
    [0.48, 0.184, 0.077, 0, 1],
    [0.56, 0.189, 0.082, 0, 0.62],
    [0.69, 0.194, 0.094, 0, 0.18],
    [0.744, 0.196, 0.099, 0, 0],
    [0.768, 0.196, 0.108, 0.67, 0],
    [0.813, 0.195, 0.119, 1, 0],
    [0.878, 0.188, 0.124, 1, 0],
    [0.902, 0.179, 0.117, 1, 0],
  ];
  for (const [row, [y, width, depth, open, offset]] of rows.entries()) {
    for (let i = 0; i <= segments; i++) {
      const t = (Math.PI * i) / segments;
      const gap = 0.03 * offset;
      const x = gap + (width - gap) * (1 - Math.cos(2 * t)) * 0.5;
      const z = Math.sin(2 * t);
      positions.push(
        side * T.MathUtils.lerp(x, width * Math.sin(t), open),
        y,
        knee[2] * offset + depth * T.MathUtils.lerp(z, Math.cos(t), open),
      );
      if (i === 0 || row === 0) continue;
      const d = row * (segments + 1) + i,
        c = d - 1,
        a = c - segments - 1,
        b = a + 1;
      if (side === 1) indices.push(a, b, d, a, d, c);
      else indices.push(a, d, b, a, c, d);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Match the smooth normals across the two stitched edges.
  const normal = geo.attributes.normal;
  for (let row = 0; row < rows.length; row++) {
    const blend = T.MathUtils.smoothstep(rows[row][0], 0.63, 0.784);
    for (let i = 0; i <= segments; i++) {
      const j = row * (segments + 1) + i;
      const angle = (i * Math.PI) / segments;
      const legX = -side * Math.cos(2 * angle),
        waistX = side * 0.64 * Math.sin(angle);
      const nz = T.MathUtils.lerp(Math.sin(2 * angle), Math.cos(angle), blend);
      normal.setXYZ(
        j,
        T.MathUtils.lerp(legX, waistX, blend),
        normal.getY(j) * 0.09,
        nz,
      );
    }
  }
  geo.normalizeNormals();
  geo.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array(normal.count * 2), 2),
  );
  return geo;
}

// A continuous hairline, swept to one side and tapered at the temples and nape.
function croppedHair() {
  const segments = 32,
    rows = 11;
  const shape = new T.SphereGeometry(
    1,
    segments,
    rows + 1,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.8,
  );
  const vertices = shape.attributes.position;
  for (let j = 0; j <= rows + 1; j++) {
    const t = Math.min(1, j / rows);
    for (let k = 0; k <= segments; k++) {
      const a = (2 * Math.PI * k) / segments;
      const x = -Math.cos(a),
        z = Math.sin(a);
      const front = T.MathUtils.smoothstep(z, 0.19, 0.79);
      const part = Math.exp(-((x - 0.49) ** 2) / 0.028);
      const angle =
        t *
        T.MathUtils.lerp(
          1.456 + 0.667 * Math.max(0, -z),
          1.171 - 0.083 * x - 0.074 * part,
          front,
        );
      const wave = front * (1 - 0.44 * x - 0.55 * part) * Math.sin(angle);
      const r = Math.sin(angle) * (j > rows ? 0.79 : 1);
      vertices.setXYZ(
        j * (segments + 1) + k,
        (0.115 + 0.025 * (1 - t)) * x * r - 0.009 * (1 - t),
        (0.162 + 0.008 * wave) * Math.cos(angle),
        (0.128 + 0.012 * wave) * z * r,
      );
    }
  }
  shape.computeVertexNormals();
  return shape;
}

function shopper({
  shirt,
  pants,
  skin,
  hair,
  bun = false,
  staff = false,
  reach = 1,
  browsing = false,
}) {
  const pieces = [];
  function piece(shape, color, position, rotation) {
    if (!shape.index)
      shape.setIndex(
        Array.from({ length: shape.attributes.position.count }, (_, i) => i),
      );
    if (rotation) shape.applyQuaternion(rotation);
    shape.translate(...position);
    const c = new T.Color(color);
    const count = shape.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(shape);
  }
  function oval(color, position, scale, angle = 0) {
    const small = Math.max(...scale) < 0.054;
    piece(
      new T.SphereGeometry(1, small ? 8 : 12, small ? 5 : 8).scale(...scale),
      color,
      position,
      new T.Quaternion().setFromEuler(new T.Euler(angle, 0, 0)),
    );
  }
  function limb(color, a, b, r, s) {
    const delta = point(b).sub(point(a));
    const midpoint = point(a).lerp(point(b), 0.5);
    piece(
      new T.CylinderGeometry(
        s,
        r,
        delta.length(),
        Math.max(r, s) < 0.04 ? 8 : 12,
      ),
      color,
      midpoint.toArray(),
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    );
  }
  function cord(color, points, radius) {
    const curve = new T.CatmullRomCurve3(points.map(point));
    piece(
      new T.TubeGeometry(
        curve,
        Math.max(10, points.length * 3),
        radius,
        5,
        false,
      ),
      color,
      [0, 0, 0],
    );
  }
  const ivory = 0xfff5dc;
  const dark = 0x20292e;
  for (const side of [-1, 1]) {
    const x = side * 0.107,
      z = side * reach * 0.078;
    const knee = [x, 0.48, z * 0.6 + 0.035];
    const ankle = [x * 1.27, 0.105, z];
    oval(dark, [x * 1.27, 0.047, z + 0.051], [0.076, 0.043, 0.148]);
    oval(
      staff ? dark : ivory,
      [x * 1.27, 0.076, z + 0.05],
      [0.074, 0.064, 0.141],
    );
    // Sneaker tongues, ankle cuffs and piping.
    limb(pants, ankle, knee, 0.06, 0.078);
    limb(
      pants,
      [x * 1.27, 0.115, z],
      [x * 1.23, 0.165, z * 0.96],
      0.069,
      0.068,
    );
    if (!staff) {
      for (let i = 0; i < 3; i++)
        limb(
          0x9f9586,
          [x * 1.27 - 0.043, 0.127 - i * 0.004, z + 0.067 + i * 0.024],
          [x * 1.27 + 0.043, 0.127 - i * 0.004, z + 0.067 + i * 0.024],
          0.005,
          0.005,
        );
      oval(shirt, [x * 1.27, 0.077, z - 0.081], [0.033, 0.025, 0.015]);
    }
    oval(pants, knee, [0.079, 0.086, 0.078]);
    piece(trouserPanel(side, knee), pants, [0, 0, 0]);
  }
  const profile = [
    [0.844, 0.202],
    [0.89, 0.202],
    [0.97, 0.187],
    [1.06, bun ? 0.155 : 0.177],
    [1.18, 0.196],
    [1.29, 0.221],
    [1.345, 0.206],
    [1.38, 0.113],
    [1.39, 0.069],
  ];
  piece(
    new T.LatheGeometry(
      profile.map(([y, r]) => new T.Vector2(r, y)),
      18,
    ).scale(1, 0.999, 0.71),
    shirt,
    [0, 0, 0],
  );
  limb(skin, [0, 1.348, 0], [0, 1.5, 0.025], 0.081, 0.068);
  limb(staff ? 0x064739 : shirt, [0, 1.366, 0], [0, 1.399, 0], 0.105, 0.091);
  const piping = staff ? 0x064739 : bun ? 0xaf4320 : 0x254469;
  piece(
    new T.TorusGeometry(0.198, 0.009, 5, 22)
      .scale(1, 0.725, 1)
      .rotateX(Math.PI / 2),
    piping,
    [0, 0.849, 0],
  );
  if (bun) {
    // The strap follows the elliptical shirt profile over the opposite shoulder.
    const leather = 0x683721;
    const strap = [
      [0.074, 0.941, -0.192],
      [0.079, 0.968, -0.148],
    ];
    for (const [sign, rows] of [
      [-1, profile],
      [1, [...profile].reverse()],
    ]) {
      for (const [y, r] of rows) {
        if (y < 0.97 || y > 1.345) continue;
        const x = 0.077 - (y - 0.97) * 0.54;
        const z = 0.71 * Math.sqrt(r * r - x * x) + 0.014;
        strap.push([x, y, sign * z]);
      }
      if (sign === -1)
        strap.push(
          [-0.13, 1.374, -0.06],
          [-0.13, 1.381, 0],
          [-0.13, 1.374, 0.06],
        );
    }
    strap.push(
      [0.167, 0.929, 0.101],
      [0.217, 0.92, 0.023],
      [0.237, 0.916, -0.054],
      [0.243, 0.921, -0.117],
    );
    cord(leather, strap, 0.013);
    // Saddle bag sits on the outside of the hip. All trim shares its local plane.
    const tilt = new T.Quaternion().setFromAxisAngle(up, -0.42);
    const onBag = (x, y, z) =>
      point([x, y, z])
        .applyQuaternion(tilt)
        .add(point([0.158, 0.846, -0.163]))
        .toArray();
    function bagPart(w, h, d, r, color, x, y, z) {
      piece(new RoundedBoxGeometry(w, h, d, 1, r), color, onBag(x, y, z), tilt);
    }
    bagPart(0.232, 0.179, 0.083, 0.034, leather, 0, 0, 0);
    bagPart(0.226, 0.107, 0.038, 0.018, 0xa4532e, 0, 0.034, -0.035);
    bagPart(0.041, 0.042, 0.013, 0.005, 0xe4ad54, 0, -0.016, -0.057);
    for (const side of [-1, 1])
      piece(
        new T.TorusGeometry(0.018, 0.004, 5, 12),
        0xe4ad54,
        onBag(0.092 * side, 0.093, 0),
        tilt,
      );
  } else if (!staff && !browsing) {
    for (const side of [-1, 1]) {
      cord(
        0x1e3144,
        [
          [side * 0.091, 1.01, -0.17],
          [side * 0.132, 1.28, -0.143],
          [side * 0.132, 1.367, -0.06],
          [side * 0.132, 1.38, 0.01],
          [side * 0.137, 1.32, 0.136],
          [side * 0.158, 1.089, 0.085],
          [side * 0.195, 1.025, 0],
          [side * 0.146, 1.011, -0.094],
          [side * 0.095, 1.01, -0.17],
        ],
        0.028,
      );
    }
    oval(0x203850, [0, 1.112, -0.17], [0.164, 0.227, 0.113]);
    oval(0x365470, [0, 1.038, -0.246], [0.135, 0.105, 0.077]);
    cord(
      0xefa051,
      Array.from({ length: 9 }, (_, i) => {
        const t = (i - 4) / 4;
        return [
          0.124 * t,
          1.054,
          -0.247 - 0.078 * Math.sqrt(1 - (t * 0.917) ** 2),
        ];
      }),
      0.005,
    );
    piece(new T.BoxGeometry(0.049, 0.04, 0.007), 0xdfac65, [0, 1.201, -0.275]);
  }
  // Continuous face surface, with a tapered jaw and a shallow nose bridge.
  const head = new T.SphereGeometry(1, 30, 20);
  const pos = head.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const jaw = Math.max(0, -y);
    const nose =
      z > 0 ? 0.013 * Math.exp(-38 * x * x - 24 * (y + 0.06) ** 2) : 0;
    pos.setXYZ(
      i,
      0.108 * x * (1 - 0.19 * jaw),
      0.136 * y,
      0.12 * z + 0.041 * jaw ** 2 + nose,
    );
  }
  head.computeVertexNormals();
  piece(head, skin, [0, 1.55, 0.043]);
  const smile = new T.CatmullRomCurve3(
    [-1, -0.5, 0, 0.5, 1].map(
      (t) =>
        new T.Vector3(0.027 * t, 1.495 + 0.006 * t * t, 0.159 - 0.002 * t * t),
    ),
  );
  piece(new T.TubeGeometry(smile, 8, 0.0018, 5, false), 0x673028, [0, 0, 0]);
  if (staff) {
    oval(hair, [0, 1.575, -0.026], [0.111, 0.098, 0.085]);
  } else if (!bun) {
    piece(croppedHair(), hair, [0, 1.55, 0.043]);
  } else {
    oval(hair, [0, 1.616, 0.021], [0.118, 0.115, 0.137], -0.3);
    oval(hair, [0, 1.569, -0.035], [0.112, 0.115, 0.086]);
    // Hair sweeps from the nape into a high, twisted bun.
    oval(hair, [0, 1.566, -0.056], [0.105, 0.106, 0.069], -0.3);
    for (const side of [-1, 1]) {
      cord(
        0x3f281d,
        [
          [side * 0.103, 1.591, 0.037],
          [side * 0.105, 1.615, -0.035],
          [side * 0.076, 1.65, -0.093],
          [side * 0.032, 1.69, -0.102],
        ],
        0.012,
      );
      cord(
        hair,
        [
          [side * 0.088, 1.631, 0.107],
          [side * 0.102, 1.585, 0.07],
          [side * 0.107, 1.527, 0.066],
        ],
        0.009,
      );
    }
    oval(0xda913f, [0, 1.684, -0.093], [0.071, 0.026, 0.062], 0.45);
    const knot = new T.SphereGeometry(1, 24, 12);
    const strands = knot.attributes.position;
    for (let i = 0; i < strands.count; i++) {
      const x = strands.getX(i),
        z = strands.getZ(i),
        y = strands.getY(i);
      const twist = 1 + 0.055 * Math.sin(7 * Math.atan2(z, x) + 3 * y);
      strands.setXYZ(i, 0.094 * x * twist, 0.078 * y, 0.083 * z * twist);
    }
    knot.computeVertexNormals();
    piece(knot, hair, [0, 1.741, -0.115]);
  }
  for (const side of [-1, 1]) {
    oval(skin, [side * 0.104, 1.543, 0.026], [0.021, 0.036, 0.021]);
    oval(dark, [side * 0.041, 1.563, 0.153], [0.008, 0.009, 0.005]);
    oval(hair, [side * 0.04, 1.583, 0.15], [0.016, 0.003, 0.004]);
    if (bun)
      piece(
        new T.TorusGeometry(0.018, 0.004, 5, 12).rotateY(0.6 * side),
        0xfbc75d,
        [side * 0.115, 1.508, 0.036],
      );
    const working = side === reach;
    const shoulder = [side * 0.193, 1.282, 0];
    const elbow = staff
      ? [side * 0.243, 1, 0.087]
      : working
        ? [side * 0.218, 1.117, 0.253]
        : [side * 0.246, 1, 0.019];
    const hand = staff
      ? [side * 0.101, 1.094, 0.277]
      : working
        ? [side * 0.153, 1.224, reach < 0 ? 0.405 : 0.445]
        : [side * 0.235, 0.737, 0.121];
    const cuff = point(shoulder).lerp(point(elbow), 0.63).toArray();
    const shoulderAxis = point(shoulder).sub(point(cuff));
    const length = shoulderAxis.length();
    const sleeve = [
      [0.071, 0],
      [0.08, length],
      [0.074, length + 0.032],
      [0.057, length + 0.057],
      [0.031, length + 0.075],
      [0, length + 0.082],
    ];
    piece(
      new T.LatheGeometry(
        sleeve.map((p) => new T.Vector2(...p)),
        14,
      ),
      shirt,
      cuff,
      new T.Quaternion().setFromUnitVectors(up, shoulderAxis.normalize()),
    );
    limb(skin, cuff, elbow, 0.057, 0.049);
    limb(
      piping,
      point(shoulder).lerp(point(elbow), 0.56).toArray(),
      cuff,
      0.074,
      0.074,
    );
    if (working || (staff && side === -1)) {
      const wrist = point(hand).lerp(point(elbow), 0.18);
      limb(
        dark,
        wrist.toArray(),
        point(hand).lerp(point(elbow), 0.3).toArray(),
        0.043,
        0.045,
      );
      piece(new T.BoxGeometry(0.039, 0.028, 0.024), 0x23655f, [
        wrist.x,
        wrist.y + 0.032,
        wrist.z,
      ]);
    }
    oval(skin, elbow, [0.05, 0.05, 0.05]);
    limb(skin, elbow, hand, 0.049, 0.033);
    if (working && !staff) {
      // Open palm tilted toward the display, thumb on the inside.
      const [x, y, z] = hand;
      oval(skin, [x, y + 0.03, z + 0.028], [0.049, 0.063, 0.027], 0.78);
      for (const [i, length] of [0.063, 0.071, 0.066, 0.051].entries()) {
        const dx = side * (i - 1.5) * 0.021;
        const base = [x + dx, y + 0.05, z + 0.046];
        const tip = [
          x + dx * 1.12,
          y + 0.05 + length,
          z + 0.089 + dx * side * 0.47,
        ];
        limb(skin, base, tip, 0.012, 0.009);
        oval(skin, tip, [0.009, 0.01, 0.009]);
      }
      const thumb = [x - side * 0.065, y + 0.049, z + 0.056];
      limb(skin, [x - side * 0.025, y + 0.013, z + 0.027], thumb, 0.021, 0.013);
      oval(skin, thumb, [0.014, 0.015, 0.014]);
    } else {
      oval(skin, hand, [0.038, 0.064, 0.035], staff ? 0.65 : -0.26);
      oval(
        skin,
        [hand[0] - side * 0.031, hand[1] + 0.01, hand[2] + 0.018],
        [0.016, 0.033, 0.017],
        0.35,
      );
    }
  }
  if (browsing) {
    const bx = -reach * 0.309;
    for (const side of [-1, 1]) {
      cord(
        dark,
        [
          [bx + side * 0.115, 0.571, -0.024],
          [bx + reach * 0.074, 0.759, 0.121],
          [bx + side * 0.115, 0.571, 0.261],
        ],
        0.01,
      );
      for (let j = 0; j < 4; j++)
        piece(new T.BoxGeometry(0.021, 0.032, 0.38), 0x116c52, [
          bx + side * 0.138,
          0.419 + j * 0.046,
          0.12,
        ]);
    }
    for (let j = 0; j < 3; j++)
      piece(new T.BoxGeometry(0.289, 0.16, 0.026), 0x149071, [
        bx,
        0.478,
        -0.056 + j * 0.174,
      ]);
    piece(new T.BoxGeometry(0.298, 0.035, 0.388), 0x154d43, [bx, 0.4, 0.12]);
    piece(new T.BoxGeometry(0.105, 0.217, 0.138), 0xf0b34a, [bx, 0.521, 0.046]);
  }
  if (staff) {
    // Polo with a short placket and a pinned ID above the tablet.
    // Follow both slopes of the chest up to the collar.
    const seam = new T.Shape();
    seam.moveTo(-0.098, 1.373);
    seam.lineTo(-0.15, 1.344);
    seam.lineTo(-0.157, 1.31);
    seam.lineTo(-0.147, 1.31);
    seam.lineTo(-0.14, 1.344);
    seam.lineTo(-0.088, 1.373);
    seam.closePath();
    const placket = new T.ExtrudeGeometry(seam, {
      depth: 0.027,
      bevelEnabled: false,
    });
    piece(placket.rotateY(Math.PI / 2), 0x064739, [-0.0135, 0, 0]);
    for (const y of [1.319, 1.341]) {
      const z = 0.157 - (y - 1.31) * 0.206;
      oval(ivory, [0, y, z + 0.003], [0.0065, 0.0065, 0.0038]);
    }
    const clip = new T.Quaternion().setFromAxisAngle(up, 0.37);
    piece(
      new T.BoxGeometry(0.092, 0.056, 0.009),
      0x084638,
      [0.093, 1.282, 0.14],
      clip,
    );
    piece(
      new T.BoxGeometry(0.08, 0.042, 0.007),
      ivory,
      [0.096, 1.282, 0.147],
      clip,
    );
    piece(
      new T.BoxGeometry(0.048, 0.009, 0.004),
      0x188365,
      [0.098, 1.282, 0.152],
      clip,
    );
    piece(
      new RoundedBoxGeometry(0.233, 0.164, 0.019, 1, 0.009).rotateX(-0.54),
      dark,
      [0, 1.134, 0.286],
    );
    oval(0xffb447, [0, 1.687, 0.171], [0.025, 0.024, 0.006]);
    oval(0x075240, [0, 1.662, 0.028], [0.131, 0.106, 0.148]);
    oval(0x075240, [0, 1.641, 0.158], [0.125, 0.012, 0.105], 0.095);
  }
  const mesh = new T.Mesh(mergeGeometries(pieces), cloth);
  mesh.castShadow = true;
  return mesh;
}
export function customers(scene, x, z, pitch) {
  const left = shopper({
    shirt: 0xd96b38,
    pants: 0x294668,
    skin: 0xb96f4d,
    hair: 0x39261e,
    bun: true,
    reach: -1,
  });
  const right = shopper({
    shirt: 0x4273a3,
    pants: 0xb89a74,
    skin: 0xdb956a,
    hair: 0x382821,
  });
  const staff = shopper({
    shirt: 0x078663,
    pants: 0x203935,
    skin: 0x995435,
    hair: 0x211b18,
    staff: true,
  });
  left.position.set(x - pitch - 0.39, 0.375, z + 0.51);
  left.rotation.y = 2.66;
  left.scale.setScalar(0.95);
  right.position.set(x + pitch + 0.39, 0.375, z + 0.55);
  right.rotation.y = -2.66;
  staff.position.set(x + 0.82, 0.375, z + 1.16);
  staff.rotation.y = -1.05;
  staff.scale.setScalar(0.98);
  scene.add(left, right, staff);
}

export function aisleShopper(scene) {
  const customer = shopper({
    shirt: 0xcf654b,
    pants: 0x334250,
    skin: 0xb97b55,
    hair: 0x452d29,
    browsing: true,
  });
  customer.position.set(-1.49, 0.375, 0.237);
  customer.rotation.y = -Math.PI / 2;
  scene.add(customer);
}
