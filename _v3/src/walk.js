import { MathUtils, Quaternion, Sphere, Vector3 } from "three";

import { shade } from "./parts.js";

const { smoothstep, lerp } = MathUtils;
const up = new Vector3(0, 1, 0);
const forward = new Vector3(0, 0, 1);

// Landings are positions along the floor, not independent looping animations.
// The torso crosses the midpoint between two supports at the instant of transfer.
function steps(length, side) {
  const marks = side
    ? [0, 0.5, 0.5, 1, 1]
    : length < 1.85
      ? [0, 0.21, 0.5, 0.79, 1, 1]
      : [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1, 1];
  const times = side
    ? [0, 0.25, 0.5, 0.75, 1]
    : marks.map((x, i) => (i ? (x + marks[i - 1]) * 0.5 : 0));
  return (progress, sign, startYaw, endYaw) => {
    const first = (side ? sign < 0 : sign > 0) ? 1 : 2;
    let i = first;
    while (i + 2 < times.length && progress > times[i]) i += 2;
    const a = marks[Math.max(0, i - 2)],
      b = marks[i];
    const t = smoothstep(progress, times[i - 1], times[i]);
    const swing = Math.sin(t * Math.PI);
    const advance = lerp(a, b, t);
    const yaw = lerp(
      startYaw,
      endYaw,
      side ? advance : smoothstep(advance, 0.62, 1),
    );
    const foot = new Vector3(0.107 * sign, 0.105, 0.059 * sign).applyAxisAngle(
      up,
      yaw,
    );
    foot.x += (lerp(a, b, t) - progress) * length;
    foot.y += swing * (side ? 0.054 : 0.084);
    // Clear the floor with the toes in the middle of a step.
    const roll = new Quaternion().setFromAxisAngle(
      new Vector3(1, 0, 0),
      swing * (0.18 - 0.28 * t),
    );
    return {
      foot,
      rotation: new Quaternion().setFromAxisAngle(up, yaw).multiply(roll),
      swing,
    };
  };
}

// Solve each knee in its forward bending plane. The ankle counter-rotates so
// the planted sole remains flat while the thigh and calf change direction.
function solve({ hip, knee, ankle }, target, rotation) {
  const line = target.sub(hip.position);
  const length = line.length();
  line.normalize();
  const upper = knee.position.length(),
    lower = ankle.position.length();
  const along =
    (upper * upper - lower * lower + length * length) / (2 * length);
  const bend = forward.clone().addScaledVector(line, -line.z).normalize();
  const thigh = line
    .clone()
    .multiplyScalar(along)
    .addScaledVector(
      bend,
      Math.sqrt(Math.max(0, upper * upper - along * along)),
    );
  const calf = line.multiplyScalar(length).sub(thigh);
  hip.quaternion.setFromUnitVectors(
    knee.position.clone().normalize(),
    thigh.normalize(),
  );
  const shin = new Quaternion().setFromUnitVectors(
    ankle.position.clone().normalize(),
    calf.normalize(),
  );
  knee.quaternion.copy(hip.quaternion).invert().multiply(shin);
  ankle.quaternion.copy(shin).invert().multiply(rotation);
}

// The scan, bag and screen face different directions. Anchor each planted
// foot to its own mark while the torso reaches ahead of the next landing.
const atReader = Math.PI - 0.27,
  atBag = atReader - 0.12,
  facingScreen = atBag + 0.83;
function pivot(sign, bodyYaw) {
  const progress = MathUtils.clamp(
    (bodyYaw - atBag) / (facingScreen - atBag),
    0,
    1,
  );
  const t =
    sign < 0 ? smoothstep(progress, 0, 0.5) : smoothstep(progress, 0.5, 1);
  const swing = Math.sin(t * Math.PI);
  const rotation = new Quaternion().setFromAxisAngle(
    up,
    lerp(atBag, facingScreen, t),
  );
  const foot = new Vector3(
    0.107 * sign,
    0.105 + 0.04 * swing,
    0.059 * sign,
  ).applyQuaternion(rotation);
  return { foot, rotation, swing };
}

export function makeWalk(body, floor = -0.85) {
  // actor() clones the GLB group. Bind the skin to its own cloned bones, never
  // to the original skeleton in the asset cache. Keep Meshopt's inverse binds.
  const find = (name) => body.getObjectByName(name);
  const mesh = find("SoloSkin");
  mesh.skeleton = mesh.skeleton.clone();
  mesh.skeleton.bones = mesh.skeleton.bones.map((bone) => find(bone.name));
  // Conservative fixed bound for the entire gait, including the swinging toes.
  mesh.boundingSphere = new Sphere(new Vector3(0, 0.7, 0), 1.12);
  const legs = ["L3", "R3"].map((s) => ({
    hip: find("leg" + s),
    knee: find("shin" + s),
    ankle: find("foot" + s),
  }));
  const arm = find("armR3");
  const scale = body.scale.x;
  const contacts = legs.map(() =>
    shade(body.parent, 0, 0, 0.222 * scale, 0.395 * scale, floor + 0.009),
  );
  const approach = steps(4.6 / scale, false);
  const across = steps(1.93 / scale, true);
  let last;
  return (enter = 1, leave = 0, sideStep = 0) => {
    const progress = leave > 0 ? 1 - leave : enter;
    const base = body.rotation.y;
    const pitch = body.rotation.x;
    // The caller restores its base pose for each frame, even when the payment
    // camera continues to move. Reuse the settled pose without solving again.
    if (
      last &&
      last.progress === progress &&
      last.sideStep === sideStep &&
      last.base === base &&
      last.pitch === pitch
    ) {
      body.rotation.y = last.yaw;
      body.position.y = last.y;
      return last.yaw - base;
    }
    const face = Math.PI * 0.5 + 0.2;
    const turn = smoothstep(progress, 0.62, 1);
    const yaw = lerp(face, base, turn);
    body.rotation.y = yaw;
    const feet = [-1, 1].map((s) => {
      if (sideStep >= 1) return pivot(s, base);
      if (sideStep > 0) return across(sideStep, s, atReader, atBag);
      return approach(progress, s, face, atReader);
    });
    // Sole shadows follow the actual anchors, fading only under the raised shoe.
    for (let i = 0; i < 2; i++) {
      const { foot, rotation, swing } = feet[i];
      const axis = forward.clone().applyQuaternion(rotation);
      const shadow = contacts[i];
      shadow.position.x = body.position.x + (foot.x + 0.039 * axis.x) * scale;
      shadow.position.z = body.position.z + (foot.z + 0.039 * axis.z) * scale;
      shadow.rotation.set(-Math.PI / 2, Math.atan2(axis.x, axis.z), 0, "YXZ");
      shadow.material.opacity = 0.86 - 0.75 * swing;
    }
    const weight = feet[1].swing - feet[0].swing;
    // The free arm opposes the advancing leg. Use fore-aft separation rather
    // than shoe height, so maximum extension falls on heel strike.
    const stride = (feet[1].foot.x - feet[0].foot.x) * (1 - turn);
    arm.rotation.x = -0.026 + 0.59 * stride;
    arm.rotation.z = 0.035 + 0.038 * Math.abs(weight);
    // Root height is limited by the supporting leg, keeping the shoes grounded.
    const inverse = body.quaternion.clone().invert();
    let height = 0;
    for (let i = 0; i < 2; i++) {
      const hip = legs[i].hip.position.clone().applyQuaternion(body.quaternion);
      const { foot } = feet[i];
      const reach =
        legs[i].knee.position.length() +
        legs[i].ankle.position.length() -
        0.002;
      const horizontal = (hip.x - foot.x) ** 2 + (hip.z - foot.z) ** 2;
      const limit =
        foot.y + Math.sqrt(Math.max(0, reach * reach - horizontal)) - hip.y;
      // Soft minimum avoids a kick as support transfers to the other foot.
      height = (height + limit - Math.hypot(height - limit, 0.006)) * 0.5;
    }
    body.position.y = height * scale;
    for (let i = 0; i < 2; i++) {
      const { foot, rotation } = feet[i];
      foot.y -= height;
      solve(
        legs[i],
        foot.applyQuaternion(inverse),
        rotation.premultiply(inverse),
      );
    }
    last = { progress, sideStep, base, pitch, yaw, y: body.position.y };
    return yaw - base;
  };
}
