// Models are already in the body's local coordinate space. Clones share
// geometry and material with the loaded portrait collection.
export function makeHead(gltfScene, i) {
  const model = gltfScene.getObjectByName("Head_" + i);
  if (!model) throw new Error("Retrato ausente no GLB: " + i);
  return model.clone();
}
