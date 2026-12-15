import * as T from "three";
// Retail0..7 are Blender profiles. Retail8 is the shared, distant silhouette.
// Fit from the decoded bounding box so the GLB artist may rearrange the source board.
export function stock(parent, models, atlas) {
  const sets = Array.from({ length: 9 }, () => []);
  const material = new T.MeshStandardMaterial({
    map: atlas,
    vertexColors: true,
    roughness: 0.46,
  });
  material.onBeforeCompile = (program) => {
    program.vertexShader =
      "attribute vec2 tile;\n" +
      program.vertexShader.replace(
        "#include <uv_vertex>",
        "#include <uv_vertex>\n vMapUv = (tile + vec2(3.,3.) + vMapUv * vec2(164.,198.)) / 1024.;",
      );
  };
  function place(x, y, z, w, h, id, d, kind) {
    const unit = Math.abs(x) < 2 && z > -8.8 && z < -3.7 ? kind : 8;
    const pose = new T.Object3D();
    pose.position.set(x, y, z);
    pose.rotation.y = (-d * Math.PI) / 2;
    const size = w * 0.94;
    pose.scale.set(size, h, size * [1, 1, 0.8, 1, 0.5, 0.74, 1, 0.88, 1][unit]);
    pose.updateMatrix();
    sets[unit].push([pose.matrix, id]);
  }
  function build() {
    for (const [k, items] of sets.entries()) {
      if (!items.length) continue;
      const node = models.getObjectByName("Retail" + k);
      const geo = node.geometry;
      geo.computeBoundingBox();
      const dim = geo.boundingBox.getSize(new T.Vector3()),
        center = geo.boundingBox.getCenter(new T.Vector3());
      const normalize = new T.Matrix4()
        .makeScale(1 / dim.x, 1 / dim.y, 1 / dim.z)
        .multiply(
          new T.Matrix4().makeTranslation(
            -center.x,
            -geo.boundingBox.min.y,
            -center.z,
          ),
        );
      const set = new T.InstancedMesh(geo, material, items.length);
      const tiles = new T.InstancedBufferAttribute(
        new Float32Array(items.length * 2),
        2,
      );
      items.forEach(([matrix, id], i) => {
        tiles.setXY(i, (id % 6) * 170, 820 - Math.floor(id / 6) * 204);
        set.setMatrixAt(i, matrix.multiply(normalize));
      });
      geo.setAttribute("tile", tiles);
      parent.add(set);
    }
  }
  return { place, build };
}
