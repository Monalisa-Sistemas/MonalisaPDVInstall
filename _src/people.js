import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Local +Z faces forward. Bake each pose into a single draw call.
const cloth = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.84,
});
const up = new T.Vector3(0, 1, 0);
const point = (a) => new T.Vector3(...a);
function shopper({
  shirt,
  pants,
  skin,
  hair,
  bun = false,
  staff = false,
  reach = 1,
}) {
  const pieces = [];
  function piece(shape, color, position, rotation) {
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
    piece(
      new T.SphereGeometry(1, 12, 8).scale(...scale),
      color,
      position,
      new T.Quaternion().setFromEuler(new T.Euler(angle, 0, 0)),
    );
  }
  function limb(color, a, b, r, s) {
    const delta = point(b).sub(point(a));
    const midpoint = point(a).lerp(point(b), 0.5);
    piece(
      new T.CylinderGeometry(s, r, delta.length(), 12),
      color,
      midpoint.toArray(),
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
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
    limb(pants, ankle, knee, 0.06, 0.078);
    oval(pants, knee, [0.079, 0.086, 0.078]);
    limb(pants, knee, [x * 0.88, 0.87, 0], 0.077, 0.103);
  }
  oval(pants, [0, 0.835, 0], [0.196, 0.15, 0.142]);
  const profile = [
    [0.868, 0.193],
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
  // Continuous face surface, with a tapered jaw and a shallow nose bridge.
  const head = new T.SphereGeometry(1, 40, 26);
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
  } else {
    oval(hair, [0, 1.616, 0.021], [0.118, 0.115, 0.137], -0.3);
    oval(hair, [0, 1.569, -0.035], [0.112, 0.115, 0.086]);
    if (bun) {
      oval(hair, [0, 1.68, -0.101], [0.09, 0.09, 0.085]);
      oval(hair, [0, 1.537, -0.061], [0.115, 0.15, 0.075]);
    } else oval(hair, [-0.027, 1.668, 0.079], [0.097, 0.063, 0.1]);
  }
  for (const side of [-1, 1]) {
    oval(skin, [side * 0.104, 1.543, 0.026], [0.021, 0.036, 0.021]);
    oval(dark, [side * 0.041, 1.563, 0.153], [0.008, 0.009, 0.005]);
    oval(hair, [side * 0.04, 1.583, 0.15], [0.016, 0.003, 0.004]);
    const working = side === reach;
    const shoulder = [side * 0.193, 1.282, 0];
    const elbow = staff
      ? [side * 0.243, 1, 0.087]
      : working
        ? [side * 0.218, 1.117, 0.253]
        : [side * 0.246, 1, 0.019];
    const hand = staff
      ? [side * 0.101, 1.131, 0.277]
      : working
        ? [side * 0.153, 1.224, reach < 0 ? 0.405 : 0.445]
        : [side * 0.235, 0.737, 0.121];
    oval(shirt, shoulder, [0.081, 0.084, 0.085]);
    const cuff = point(shoulder).lerp(point(elbow), 0.63).toArray();
    limb(shirt, shoulder, cuff, 0.082, 0.071);
    limb(skin, cuff, elbow, 0.057, 0.049);
    oval(skin, elbow, [0.05, 0.05, 0.05]);
    limb(skin, elbow, hand, 0.053, 0.033);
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
  if (staff) {
    piece(
      new T.BoxGeometry(0.233, 0.164, 0.019).rotateX(-0.54),
      dark,
      [0, 1.168, 0.286],
    );
    piece(new T.BoxGeometry(0.083, 0.048, 0.012), ivory, [0.093, 1.284, 0.14]);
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
