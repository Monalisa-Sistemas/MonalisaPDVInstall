import { Group } from "three";

// The GLB supplies five independent bodies, each with a single vertex-coloured material.
// The two walking rigs use a root, two hips, two knees and two shoulder pivots.
// Reparent the original nodes with their skeletons intact, once per actor.
export function makeBody(gltfScene, i) {
  const body = new Group();
  const mesh = gltfScene.getObjectByName("Corpo" + i);
  if (!mesh) throw new Error("Corpo ausente " + i);
  const rig = gltfScene.getObjectByName("Passo" + i);
  if (rig) body.add(rig);
  if (!mesh.parent || mesh.parent === gltfScene) body.add(mesh);
  mesh.castShadow = true;
  if (i < 2) {
    mesh.frustumCulled = false;
    const limbs = ["L", "R"].map((side) =>
      ["leg", "shin", "arm"].map((name) =>
        mesh.skeleton.getBoneByName(name + side + i),
      ),
    );
    body.userData.pose = (stride = 0, lift = 0) => {
      limbs.forEach(([hip, knee, arm], j) => {
        const sign = j ? 1 : -1;
        const flex = Math.max(0, -sign * lift) * Math.abs(stride);
        hip.rotation.x = sign * stride * 0.32 - 0.12 * flex;
        knee.rotation.x = 0.28 * flex;
        // Solve the heel/toe support point for the current stance.
        const theta = hip.rotation.x + knee.rotation.x;
        const tip = theta >= 0 ? 0.161 : -0.083;
        hip.position.y =
          0.336 * Math.cos(hip.rotation.x) +
          0.43 * Math.cos(theta) +
          tip * Math.sin(theta) +
          0.033 * flex;
        arm.rotation.x = -sign * stride * (i === 0 && j ? 0.13 : 0.235);
      });
    };
  } else body.userData.pose = () => {};
  return body;
}
