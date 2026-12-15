import * as T from "three";
import { add } from "./parts.js";
const { smoothstep: ease } = T.MathUtils;
const V = (...a) => new T.Vector3(...a);

export const shelfHeight = 0.202 + 3 * 0.367 + 0.043 / 2;
export const canSize = 0.2;
export const aisleZ = -5.99;
// The ledge is 12 mm higher than the shelf. Lift vertically before withdrawing.
export function pickup(p) {
  const lift = ease(p, 1.56, 1.64),
    pull = ease(p, 1.64, 1.94);
  return [1.7 - 0.504 * pull, shelfHeight + 0.036 * lift, aisleZ, canSize];
}
export function arm(scene, person, hand) {
  const root = add(scene, new T.Group());
  const skin = new T.MeshStandardMaterial({ color: 0xd99972, roughness: 0.76 });
  const shirt = new T.MeshStandardMaterial({ color: 0xd15e3d });
  const band = new T.MeshStandardMaterial({ color: 0x183939 });
  const edge = new T.MeshStandardMaterial({ color: 0xa6422d });
  // A continuous swept forearm follows the solved elbow. A separate cuff hides the wrist seam.
  function surface(mat, rows) {
    const n = 24,
      g = new T.BufferGeometry();
    const pos = new T.BufferAttribute(
      new Float32Array(rows * n * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
    const faces = [];
    for (let i = 1; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const a = (i - 1) * n + j,
          b = (i - 1) * n + ((j + 1) % n);
        faces.push(a, b, b + n, a, b + n, a + n);
      }
    g.setIndex(faces);
    g.setAttribute("position", pos);
    const mesh = add(root, new T.Mesh(g, mat));
    mesh.frustumCulled = false;
    return (rings) => {
      const pivot = V(0, 0, 1);
      rings.forEach(([center, r], i) => {
        const axis = rings[Math.min(i + 1, rows - 1)][0]
          .clone()
          .sub(rings[Math.max(0, i - 1)][0])
          .normalize();
        pivot.addScaledVector(axis, -pivot.dot(axis)).normalize();
        const perp = axis.clone().cross(pivot);
        for (let j = 0; j < n; j++) {
          const a = (j * 2 * Math.PI) / n;
          const p = center
            .clone()
            .addScaledVector(pivot, r * Math.cos(a))
            .addScaledVector(perp, r * Math.sin(a));
          pos.setXYZ(i * n + j, p.x, p.y, p.z);
        }
      });
      pos.needsUpdate = true;
      g.computeVertexNormals();
    };
  }
  const sleeve = surface(shirt, 8),
    hem = surface(edge, 4),
    skinArm = surface(skin, 13),
    watch = surface(band, 4);
  const palm = hand.getObjectByName("Pegada");
  root.add(hand);
  palm.material = skin;
  const shapes = [];
  hand.traverse((part) => {
    if (part.morphTargetInfluences) shapes.push(part);
  });
  return (p) => {
    if (root.userData.last === p) return;
    root.userData.last = p;
    const [x, y, z] = pickup(p);
    const approach = ease(p, 1.12, 1.435),
      closed = ease(p, 1.435, 1.555) - ease(p, 1.79, 1.849),
      release = ease(p, 1.808, 1.92);
    const center = V(
      x - 0.225 * (1 - approach) - 0.042 * (1 - closed) - 0.053 * release,
      y + 0.122 - 0.088 * (1 - approach) - 0.391 * release,
      z + 0.112 * release,
    );
    const W = center.clone().add(V(-0.134, -0.026, 0.004));
    const A = person.position.clone().add(V(0, 1.282, 0.165));
    // Equal-length upper arm and forearm. The elbow bends out toward the aisle.
    const axis = W.clone().sub(A),
      half = axis.length() * 0.5;
    axis.normalize();
    const pole = V(0, -0.62, 0.8);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const B = A.clone()
      .lerp(W, 0.5)
      .addScaledVector(pole, Math.sqrt(Math.max(0, 0.278 ** 2 - half ** 2)));
    const upper = (t) => A.clone().lerp(B, t);
    const lower = (t) => B.clone().lerp(W, t);
    const joint = (t) => upper(0.78 + t * 0.22).lerp(lower(0.22 * t), t);
    const shoulder = A.clone().add(V(-0.036, 0, -0.07));
    sleeve([
      [shoulder, 0.045],
      [shoulder.clone().lerp(A, 0.36), 0.073],
      [A, 0.089],
      [upper(0.12), 0.087],
      [upper(0.3), 0.082],
      [upper(0.47), 0.076],
      [upper(0.555), 0.074],
      [upper(0.56), 0.046],
    ]);
    hem([
      [upper(0.51), 0.076],
      [upper(0.514), 0.077],
      [upper(0.554), 0.076],
      [upper(0.563), 0.069],
    ]);
    skinArm([
      [upper(0.41), 0.059],
      [upper(0.61), 0.055],
      [upper(0.74), 0.049],
      [joint(0), 0.047],
      [joint(0.23), 0.046],
      [joint(0.47), 0.045],
      [joint(0.72), 0.044],
      [joint(1), 0.045],
      [lower(0.32), 0.0445],
      [lower(0.51), 0.04],
      [lower(0.68), 0.034],
      [lower(0.88), 0.031],
      [W.clone().add(V(0.003, 0, 0)), 0.028],
    ]);
    watch([
      [lower(0.916), 0.031],
      [lower(0.927), 0.035],
      [W.clone().add(V(0.012, 0, 0)), 0.034],
      [W.clone().add(V(0.014, 0, 0)), 0.027],
    ]);
    hand.position.copy(center);
    for (const part of shapes) part.morphTargetInfluences[0] = closed;
  };
}
