import * as T from "three";
import { wrap } from "./can.js";

let print;
function assemble(scene, level) {
  const can = new T.Group();
  const label = scene.getObjectByName(level + "Label").clone();
  const metal = scene.getObjectByName(level + "Metal").clone();
  // GLTFLoader uses top-left texture coordinates. Keep the existing canvas
  // unmodified so the original procedural preview still uses its own UVs.
  if (!print) {
    print = wrap().clone();
    print.flipY = false;
    print.needsUpdate = true;
  }
  label.material = new T.MeshStandardMaterial({
    map: print,
    metalness: level === "Studio" ? 0.17 : 0.12,
    roughness: level === "Studio" ? 0.32 : 0.4,
  });
  metal.material = metal.material.clone();
  can.add(label, metal);
  return can;
}

export const can = (gltfScene) => assemble(gltfScene, "Studio");
export const shelfCan = (gltfScene) => assemble(gltfScene, "Shelf");
