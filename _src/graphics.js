import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bake only parts that share a material and move together. Text decals stay independent.
export function combineParts(group) {
  const batches = new Map();
  for (const part of group.children) {
    if (!part.isMesh || part.material.transparent) continue;
    const { item, offset } = part.userData;
    const key = [
      part.material.id,
      part.castShadow,
      part.receiveShadow,
      item,
      offset,
    ].join("/");
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(part);
  }
  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const geometry = mergeGeometries(
      parts.map((part) => {
        part.updateMatrix();
        const copy = part.geometry.index
          ? part.geometry.toNonIndexed()
          : part.geometry.clone();
        return copy.applyMatrix4(part.matrix);
      }),
    );
    const [first, ...rest] = parts;
    first.geometry = geometry;
    first.position.setScalar(0);
    first.rotation.set(0, 0, 0);
    first.scale.setScalar(1);
    group.remove(...rest);
  }
  return group;
}
