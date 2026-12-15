import * as T from "three";

// Blender local +X is the nose. Offsets on the mesh itself belong to the
// Meshopt quantizer, so the parking transform must be applied one level up.
export function cars(parent, gltfScene) {
  if (!gltfScene) return;
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    metalness: 0.292,
    roughness: 0.285,
  });
  const tint = new T.MeshStandardMaterial({
    color: 0x376274,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    metalness: 0.29,
    roughness: 0.147,
    forceSinglePass: true,
  });
  for (const [name, x, heading] of [
    ["Aruna", -5.3, -Math.PI / 2 + 0.102],
    ["Vento", 5.3, Math.PI / 2 + 0.111],
  ]) {
    const vehicle = gltfScene.getObjectByName(name);
    const space = new T.Group();
    space.position.set(x, -0.082, 10.26);
    space.rotation.y = heading;
    vehicle.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const glass = mesh.material.name === "Vidro";
      mesh.material = glass ? tint : finish;
      mesh.receiveShadow = mesh.castShadow = !glass;
    });
    space.add(vehicle);
    parent.add(space);
  }
}
