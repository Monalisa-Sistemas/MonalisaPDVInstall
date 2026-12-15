import * as T from "three";
// Tapered trolleys share a single mesh, with handles facing the open end of the bay.
export function entrada(parent, gltfScene) {
  const cart = gltfScene.getObjectByName("Trolley"),
    plaza = gltfScene.getObjectByName("Plaza");
  cart.updateWorldMatrix(true, false);
  const metal = cart.material.clone();
  metal.metalness = 0.49;
  metal.roughness = 0.284;
  metal.side = T.DoubleSide;
  const carts = new T.InstancedMesh(cart.geometry, metal, 8);
  let index = 0;
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const pose = new T.Matrix4()
        .makeRotationY(side === 1 ? Math.PI : 0)
        .setPosition(side * (4.65 + i * 0.297), 0, 2.62);
      carts.setMatrixAt(index++, pose.multiply(cart.matrixWorld));
    }
  carts.castShadow =
    carts.receiveShadow =
    plaza.castShadow =
    plaza.receiveShadow =
      true;
  plaza.material.side = T.DoubleSide;
  parent.add(plaza, carts);
}
