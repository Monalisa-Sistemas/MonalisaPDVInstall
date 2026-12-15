import { makeWalk } from "./walk.js";
import * as T from "three";
import { add } from "./parts.js";
const { smoothstep: ease } = T.MathUtils;
const V = (...a) => new T.Vector3(...a);

function actor(parent, model, name, size, x, y, z, yaw) {
  const body = add(parent, new T.Group(), x, y, z, size, yaw);
  const pivot = add(body, new T.Group(), 0, 1.395, 0.005);
  const head = add(pivot, new T.Group(), 0, -1.395, -0.005);
  head.add(
    model.getObjectByName(name === "Operator" ? "Head_4" : "Head_3").clone(),
  );
  body.add(model.getObjectByName(name).clone());
  return { body, pivot };
}

export function cashier(parent, model, source) {
  const size = 4.9;
  const buyer = actor(parent, model, "Buyer", 4.72, -2.25, -4.3, -2.34, 0.38);
  const operator = actor(
    parent,
    model,
    "Operator",
    size,
    1.13,
    -4.3,
    3.39,
    Math.PI + 0.54,
  );
  const move = scanArm(parent, operator.body, source.clone(true), size, false);
  return (p, product) => {
    if (p < 2.2) return;
    const follow = ease(p, 2.88, 4.44),
      carry = ease(p, 3.38, 4.38),
      rest = ease(p, 4.49, 4.85);
    buyer.pivot.rotation.set(
      0.27 - 0.21 * follow,
      0.39 * follow - 0.23 * rest,
      0,
    );
    operator.body.rotation.set(
      0.085 + 0.04 * follow - 0.125 * rest,
      Math.PI + 0.54 - 0.39 * carry + 0.28 * rest,
      0,
      "YXZ",
    );
    operator.body.position.x = 1.13 + 1.91 * carry - 0.45 * rest;
    operator.pivot.rotation.set(
      0.39 - 0.31 * carry,
      0.14 - 0.32 * carry + 0.45 * rest,
      0,
    );
    move(
      product,
      ease(p, 2.56, 2.89),
      ease(p, 2.89, 2.98) - ease(p, 4.42, 4.475),
      ease(p, 4.54, 4.805),
      p,
    );
  };
}

export function selfCustomer(parent, model, source) {
  const size = 2.95;
  const buyer = actor(
    parent,
    model,
    "Solo",
    size,
    -0.8,
    0,
    1.7,
    Math.PI - 0.34,
  );
  const move = scanArm(parent, buyer.body, source.clone(true), size, true);
  const walk = makeWalk(buyer.body);
  return (p, product, enter, sideStep) => {
    const reach = ease(p, 6.73, 7.36),
      deposit = ease(p, 7.47, 8.53),
      release = ease(p, 8.59, 8.88);
    const idle = release;
    buyer.pivot.rotation.set(
      0.11 + 0.16 * reach - 0.22 * release,
      -0.25 * deposit + 0.54 * release,
      0,
    );
    buyer.body.rotation.set(
      0.006 + 0.026 * reach - 0.024 * release,
      Math.PI - 0.27 - 0.12 * deposit + 0.83 * release,
      0,
      "YXZ",
    );
    walk(enter, 0, sideStep);
    buyer.body.position.y -= 0.85;
    move(product, 1, 1 - ease(p, 8.456, 8.508), idle, p);
  };
}

// The hand uses the shared shelf morph, with the wrist solved relative to the can.
function scanArm(scene, body, hand, size, solo) {
  const root = add(scene, new T.Group());
  const skin = new T.MeshStandardMaterial({
    color: solo ? 0xe0a17e : 0x9c6048,
    roughness: 0.76,
  });
  const shirt = new T.MeshStandardMaterial({
    color: solo ? 0xd86644 : 0x08725b,
  });
  // One rigid silicone band. Revolve both rounded lips and the inner bore
  // in one mesh, then orient it as a unit with the distal forearm.
  const profile = [
    [26, -14],
    [31, -14],
    [33.4, -13.7],
    [35.2, -12.6],
    [36.2, -10.5],
    [36.45, -7],
    [36.6, 0],
    [36.45, 7],
    [36.2, 10.5],
    [35.2, 12.6],
    [33.4, 13.7],
    [31, 14],
    [26, 14],
    [26, -14],
  ].map(([radius, y]) => new T.Vector2(radius / 1000, y / 1000));
  const cuff = new T.Mesh(
    new T.LatheGeometry(profile, 64),
    new T.MeshStandardMaterial({
      color: 0x173b38,
      roughness: 0.42,
      metalness: 0.055,
    }),
  );
  cuff.name = "Pulseira";
  root.add(cuff);
  const up = V(0, 1, 0);
  const edge = new T.MeshStandardMaterial({
    color: solo ? 0xa6422d : 0x063f36,
  });
  function surface(mat, rows, n = 16) {
    const g = new T.BufferGeometry();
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
    if (mat === skin) mesh.name = "Braco";
    mesh.frustumCulled = false;
    const cos = Array.from({ length: n }, (_, j) =>
      Math.cos((j * 2 * Math.PI) / n),
    );
    const sin = Array.from({ length: n }, (_, j) =>
      Math.sin((j * 2 * Math.PI) / n),
    );
    const point = V();
    return (rings, bendNormal, flex = 0) => {
      const pivot = V(1, 0, 0);
      rings.forEach(([center, r], i) => {
        const axis = rings[Math.min(i + 1, rows - 1)][0]
          .clone()
          .sub(rings[Math.max(0, i - 1)][0])
          .normalize();
        pivot.addScaledVector(axis, -pivot.dot(axis)).normalize();
        const perp = axis.clone().cross(pivot);
        for (let j = 0; j < n; j++) {
          point
            .copy(center)
            .addScaledVector(pivot, r * cos[j])
            .addScaledVector(perp, r * sin[j]);
          if (bendNormal && i >= 3 && i <= 7) {
            // Project a short olecranon behind the hinge, and tuck the inside
            // of the elbow into a small flexion crease. Keep the sides smooth.
            const q = point.clone().sub(center).dot(bendNormal) / r;
            const weight = [0, 0.38, 1, 0.39, 0][i - 3];
            const outer = Math.max(0, q) ** 3,
              inner = Math.max(0, -q) ** 3;
            point.addScaledVector(
              bendNormal,
              weight * flex * (outer * 0.014 + inner * 0.008),
            );
          }
          pos.setXYZ(i * n + j, point.x, point.y, point.z);
        }
      });
      pos.needsUpdate = true;
      g.computeVertexNormals();
    };
  }
  const sleeve = surface(shirt, 8),
    hem = surface(edge, 4),
    skinArm = surface(skin, 18, 40);
  const palm = hand.getObjectByName("Pegada");
  root.add(hand);
  palm.material = skin;
  // Tuck the flat cut of the shared studio hand into the arm's rounded end.
  // The glTF coordinates are quantised, so apply this once in model metres.
  palm.geometry = palm.geometry.clone();
  const wrist = palm.geometry.attributes.position;
  for (let i = 0; i < wrist.count; i++) {
    const x = wrist.getX(i) * palm.scale.x + palm.position.x;
    if (x >= (solo ? -0.099 : -0.109)) continue;
    const inset = solo
      ? ease(-x, 0.099, 0.14) * 0.36
      : ease(-x, 0.109, 0.145) * 0.36;
    const y = wrist.getY(i),
      z = wrist.getZ(i);
    wrist.setXYZ(
      i,
      wrist.getX(i),
      y + inset * ((-0.026 - palm.position.y) / palm.scale.y - y),
      z + inset * ((0.004 - palm.position.z) / palm.scale.z - z),
    );
  }
  const shapes = [];
  hand.traverse((part) => {
    if (part.morphTargetInfluences) shapes.push(part);
  });
  root.scale.setScalar(size);
  const previous = V(NaN, NaN, NaN);
  let lastPhase, lastScale;
  return (product, approach, closed, release, progress = 0) => {
    // At rest the actors stay in the shot during payment and printing.
    // Avoid rewriting any dynamic vertex buffers after the hand has settled.
    const pose = solo ? Math.min(8.95, progress) : Math.min(4.85, progress);
    if (
      pose === lastPhase &&
      (release === 1 ||
        (lastScale === product.scale.x && previous.equals(product.position)))
    )
      return;
    previous.copy(product.position);
    lastScale = product.scale.x;
    lastPhase = pose;
    const k = (release === 1 ? (solo ? 0.5 : 0.7) : product.scale.x) / size;
    const center = product.position.clone().divideScalar(size);
    center.y += k * (solo ? 0.58 : 0.61);

    const mirror = solo ? -1 : 1;
    const A = V((solo ? 0.211 : 0.193) * mirror, 1.282, 0)
      .applyQuaternion(body.quaternion)
      .addScaledVector(body.position, 1 / size);
    const home = V(
      (solo ? 0.241 : 0.255) * mirror,
      solo ? 0.612 : 0.938,
      solo ? 0.061 : 0.315,
    )
      .applyQuaternion(body.quaternion)
      .addScaledVector(body.position, 1 / size);
    // Keep the palm clear of the rim while the can settles into its slot.
    if (!solo && progress >= 4.42) {
      const pull = ease(progress, 4.475, 4.55);
      center.y = Math.max(center.y, 2.145 / size);
      center.x -= 0.022 * pull;
      center.z += 0.082 * pull;
    }
    if (solo && progress >= 8.45) {
      // Open around the cylinder, slide the palm back along the fingers,
      // then rotate the empty hand once the tips are clear of the rim.
      const pull = ease(progress, 8.505, 8.595);
      center.y = Math.max(center.y, 2.3 / size);
      center.x += 0.033 * pull;
      center.z += 0.108 * pull;
    }
    center.lerp(home, release);
    if (!solo) center.x += 0.094 * Math.sin(release * Math.PI);
    center.y +=
      Math.sin(release * Math.PI) * (solo && progress > 8.5 ? 0.135 : 0.11);
    // In the source grip the thumb is at local -Z (right hand). Operator
    // uses the left shoulder, while the self-checkout customer uses the right.
    // Mirror the depth axis of the entire palm, nails and morph together.
    // Give the pads clearance between the open and wrapped morphs.
    const spread = 5 * k * (1 + 0.049 * (1 - closed));
    hand.scale.set(spread, solo ? 1.12 : 1, -spread * mirror);
    // Turn the grip around the can with the sidestep. Keep the elbow below
    // the shoulder so the forearm follows the grip instead of crossing it.
    hand.rotation.set(
      solo ? 0 : release * 0.74 - 0.072 * (1 - ease(progress, 2.77, 2.88)),
      solo
        ? 2.14 -
            0.55 * ease(progress, 7.4, 7.945) +
            0.25 * ease(progress, 8.08, 8.48)
        : 2.27 -
            0.49 * ease(progress, 2.84, 3.85) -
            0.48 * ease(progress, 4.01, 4.41) +
            0.73 * release,
      0,
      "YXZ",
    );
    if (solo && release > 0) {
      // In a resting right hand the index points down and the thumb faces
      // forward. Use the shoulder frame through the turn, including the roll.
      const down = V(0.014, -1, 0.14).normalize();
      const out = down
        .clone()
        .cross(V(0, 0, 1))
        .normalize();
      const forward = out.clone().cross(down);
      const rest = body.quaternion
        .clone()
        .multiply(
          new T.Quaternion().setFromRotationMatrix(
            new T.Matrix4().makeBasis(down, forward, out),
          ),
        );
      hand.quaternion.slerp(rest, release);
    }
    const direction = V(1, 0, 0).applyQuaternion(hand.quaternion);
    if (!solo) {
      center.addScaledVector(direction, -0.212 * (1 - approach));
      center.y += 0.055 * (1 - approach);
    }
    const W = V(-0.134, -0.026, 0.004)
      .multiply(hand.scale)
      .applyQuaternion(hand.quaternion)
      .add(center);
    const axis = W.clone().sub(A),
      half = axis.length() * 0.5;
    axis.normalize();
    const pole = solo
      ? V(-0.26, -1, 0.15).applyQuaternion(body.quaternion)
      : V(-0.66 + 0.46 * ease(progress, 3.86, 4.34), -0.83, 0.24);
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const B = A.clone()
      .lerp(W, 0.5)
      .addScaledVector(
        pole,
        Math.sqrt(Math.max(0, (solo ? 0.29 : 0.286) ** 2 - half ** 2)),
      );
    // The pole is projected before solving. Moving the elbow afterwards
    // would stretch the forearm as the customer turns towards the bags.
    const upper = (t) => A.clone().lerp(B, t);
    // Radius and ulna form a straight segment. Rotate the free hand at
    // the carpus, never bend the forearm to match the fingers.
    const forearm = W.clone().sub(B).normalize();
    const loose = ease(release, 0, 0.19);
    if (loose > 0) {
      const delta = new T.Quaternion().setFromUnitVectors(direction, forearm);
      const swing = new T.Quaternion().slerp(delta, 0.94 * loose);
      hand.quaternion.premultiply(swing);
      direction.applyQuaternion(swing);
      center.sub(W).applyQuaternion(swing).add(W);
    }
    const lower = (t) => B.clone().lerp(W, t);
    const joint = (t) => upper(0.8 + 0.2 * t).lerp(lower(0.2 * t), t);
    const upperAxis = B.clone().sub(A).normalize();
    const bendNormal = upperAxis.clone().sub(forearm);
    const flex = Math.min(1, bendNormal.length() * 0.77);
    bendNormal.normalize();
    const shoulder = A.clone().add(
      V(-0.074 * mirror, 0, 0).applyQuaternion(body.quaternion),
    );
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
    cuff.position.copy(W).addScaledVector(forearm, solo ? -0.015 : -0.011);
    cuff.quaternion.setFromUnitVectors(up, forearm);
    const ring = (d, r) => [W.clone().addScaledVector(forearm, d), r];
    skinArm(
      [
        [upper(0.41), 0.059],
        [upper(0.61), 0.055],
        [upper(0.735), 0.049],
        [joint(0), 0.047],
        [joint(0.23), 0.046],
        [joint(0.5), 0.041],
        [joint(0.72), 0.044],
        [joint(1), 0.045],
        [lower(0.3), 0.047],
        [lower(0.44), 0.0448],
        [lower(0.57), 0.0405],
        [lower(0.69), 0.0352],
        ring(-0.055, 0.0321),
        ring(-0.033, 0.0305),
        ring(-0.023, 0.0297),
        ring(-0.008, 0.0285),
        ring(0.002, solo ? 0.023 : 0.026),
        ring(0.007, 0.001),
      ],
      bendNormal,
      flex,
    );
    hand.position.copy(center);
    for (const part of shapes)
      part.morphTargetInfluences[0] = closed + 0.22 * release;
    // Relax only the opposed thumb. The four finger pads keep their full shape.
    palm.morphTargetInfluences[1] = solo
      ? 0.78 * ease(release, 0, 0.24)
      : 1 - ease(progress, 2.74, 2.835) + 0.78 * ease(release, 0, 0.24);
  };
}
