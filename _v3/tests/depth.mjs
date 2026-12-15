// With the Vite development server running, exercise the exported meshes and
// the camera used by the visit. The inspection hook only exists in this test.
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.route("**/src/stage.js*", async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    const hook = "renderer.render(scene, camera);";
    assert.ok(code.includes(hook));
    await route.fulfill({
      response,
      body: code.replace(
        hook,
        hook +
          "\nwindow.depthProbe = { camera, renderer, interior, exterior, cast, till, draw, T };",
      ),
    });
  });
  const failures = [];
  const cases = [1366, 393].flatMap((width) =>
    [false, true].map((self) => ({
      width,
      height: width === 1366 ? 768 : 852,
      self,
    })),
  );
  for (const { self, ...viewport } of cases) {
    await page.setViewportSize(viewport);
    await page.goto("http://127.0.0.1:3220/?review" + (self ? "&self" : ""));
    await page.waitForFunction(() => window.depthProbe && window.review);
    const result = await page.evaluate((self) => {
      const { camera, renderer, interior, exterior, cast, till, draw, T } =
        window.depthProbe;
      if (self) {
        window.review.jump(5);
        const [side] = boxes(till, 0x083b36);
        const [rear] = boxes(till, 0x153c38);
        const strip = boxes(till, 0xffc98f).find(
          (box) => box.max.z - box.min.z > box.max.x - box.min.x,
        );
        if (!side || !rear || !strip)
          throw Error("Rodapé ou fita de luz ausente");

        // Inspect the milk cap and neck by finish, in product-local coordinates.
        // The merged product mesh keeps vertex colors after it has been posed.
        const color = new T.Color(),
          point = new T.Vector3(),
          rimClearances = [];
        till.traverseVisible((node) => {
          const { position, color: tint } = node.geometry?.attributes ?? {};
          if (!position || !tint) return;
          const cap = new T.Box3(),
            neck = new T.Box3();
          for (let i = 0; i < tint.count; i++) {
            if (color.fromBufferAttribute(tint, i).getHex() === 0x118797)
              cap.expandByPoint(point.fromBufferAttribute(position, i));
          }
          if (cap.isEmpty()) return;
          const capHeight = cap.max.y - cap.min.y;
          for (let i = 0; i < tint.count; i++) {
            point.fromBufferAttribute(position, i);
            if (
              point.y > cap.min.y - 2 * capHeight &&
              point.y < cap.max.y &&
              color.fromBufferAttribute(tint, i).getHex() === 0xfffae6
            )
              neck.expandByPoint(point);
          }
          if (neck.isEmpty()) throw Error("Gargalo do leite ausente");
          rimClearances.push(
            Math.min(
              neck.min.x - cap.min.x,
              cap.max.x - neck.max.x,
              neck.min.z - cap.min.z,
              cap.max.z - neck.max.z,
            ),
          );
        });
        if (!rimClearances.length) throw Error("Tampa do leite ausente");
        return {
          trimGap: side.min.z - rear.max.z,
          stripGap: strip.min.z - rear.max.z,
          stripHeight: strip.min.y - side.max.y,
          rimClearance: Math.min(...rimClearances),
        };
      }
      const gl = renderer.getContext();
      const mesh = interior.getObjectByName("Produce");
      const { index, attributes } = mesh.geometry;
      const marker = new T.Vector3();
      let triangles = 0;
      // The Hortifrúti placard is in the sixth row of the produce atlas.
      for (let i = 0; i < index.count; i += 3) {
        const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
        if (
          !ids.every((id) => {
            const v = attributes.uv.getY(id);
            return v > 5 / 8 && v < 6 / 8;
          })
        )
          continue;
        for (const id of ids) {
          marker.add(
            new T.Vector3().fromBufferAttribute(attributes.position, id),
          );
        }
        triangles++;
      }
      if (!triangles) throw Error("Placa do Hortifrúti ausente");
      mesh.localToWorld(marker.divideScalar(triangles * 3));
      // Nudge the ray off the diagonal where the placard triangles meet.
      marker.x += 0.05;
      const ticks = [],
        ray = new T.Raycaster(),
        direction = new T.Vector3();
      for (const p of [0, 0.12, 0.28, 0.48, 0.63, 0.48, 0.28, 0.12, 0]) {
        window.review.jump(p);
        ray.set(
          camera.position,
          direction.subVectors(marker, camera.position).normalize(),
        );
        const hits = ray.intersectObject(mesh, false);
        const sign = hits.find((hit) => hit.uv?.y > 5 / 8 && hit.uv?.y < 6 / 8);
        const support =
          sign && hits.find((hit) => hit.distance > sign.distance + 1e-5);
        if (!support) throw Error("Placa ou suporte sem interseção em p=" + p);
        const depthDelta =
          support.point.project(camera).z - sign.point.project(camera).z;
        // NDC [-1,1] maps onto the fixed-point WebGL depth buffer [0,1].
        ticks.push([
          p,
          (depthDelta * (2 ** gl.getParameter(gl.DEPTH_BITS) - 1)) / 2,
        ]);
      }

      function boxes(parent, colorHex) {
        const result = [],
          color = new T.Color(),
          matrix = new T.Matrix4();
        parent.traverseVisible((node) => {
          if (!node.isInstancedMesh || node.geometry.type !== "BoxGeometry")
            return;
          node.geometry.computeBoundingBox();
          for (let i = 0; i < node.count; i++) {
            node.getColorAt(i, color);
            if (color.getHex() !== colorHex) continue;
            node.getMatrixAt(i, matrix);
            matrix.premultiply(node.matrixWorld);
            result.push(node.geometry.boundingBox.clone().applyMatrix4(matrix));
          }
        });
        return result;
      }
      const walls = boxes(interior, 0x082e2b).filter(
        (box) => box.max.z - box.min.z > 15 && box.max.y - box.min.y > 3,
      );
      const fixtures = boxes(interior, 0x66665b);
      if (walls.length !== 2 || !fixtures.length)
        throw Error("Geometria do teto ausente");
      const coplanar = walls.flatMap((wall) => {
        const innerFace = wall.max.x < 0 ? "max" : "min";
        return fixtures
          .filter(
            (fixture) =>
              fixture.intersectsBox(wall) &&
              Math.abs(fixture[innerFace].x - wall[innerFace].x) < 0.0001,
          )
          .map((fixture) => fixture.getCenter(new T.Vector3()).toArray());
      });
      const curb = boxes(exterior, 0xada497)[0];
      const pavement = exterior.children.find(
        (node) =>
          node.geometry?.type === "PlaneGeometry" &&
          node.geometry.parameters.width > 25,
      );
      if (!curb || !pavement) throw Error("Calçada ou guia ausente");
      const pavementBounds = new T.Box3().setFromObject(pavement);
      const curbCoplanar =
        Math.abs(curb.max.y - pavementBounds.max.y) < 0.0001 &&
        Math.min(curb.max.z, pavementBounds.max.z) -
          Math.max(curb.min.z, pavementBounds.min.z) >
          0.0001;
      const doorTrim = [0xffaa50, 0xf9eacf].flatMap((color) =>
        boxes(exterior, color).filter(
          (box) =>
            box.min.y > 0.9 && box.max.y < 1.15 && box.max.x - box.min.x > 1,
        ),
      );
      const doorFrames = boxes(exterior, 0x082e2b).filter(
        (box) =>
          box.max.y - box.min.y > 2.9 &&
          box.max.x - box.min.x < 0.08 &&
          box.min.z > 0.05 &&
          box.max.z < 0.2,
      );
      if (doorTrim.length !== 4 || doorFrames.length !== 4)
        throw Error("Acabamento ou batentes das portas ausentes");
      const coplanarDoorTrim = doorTrim.filter((trim) =>
        doorFrames.some(
          (frame) =>
            Math.abs(trim.max.z - frame.max.z) < 0.0001 &&
            Math.min(trim.max.x, frame.max.x) -
              Math.max(trim.min.x, frame.min.x) >
              0.0001,
        ),
      ).length;

      // Cast and cars can meet the near plane at the edges of a dragged view.
      const clipped = [];
      for (const [p, yaw, pitch, targets, coords] of [
        [0.81, 1, 0, [cast.children[0]], [[1, -0.5]]],
        ...[0.24, 0.26].map((p) => [
          p,
          -1,
          -0.73,
          ["Aruna", "Vento"].map((name) => exterior.getObjectByName(name)),
          [-1, 1].flatMap((u) => [-1, -0.5, 0, 0.5, 1].map((v) => [u, v])),
        ]),
      ]) {
        draw(p, 0, yaw, pitch);
        const meshes = [];
        for (const target of targets) {
          if (!target) throw Error("Malha da passagem da câmera ausente");
          target.traverseVisible((node) => {
            if (!node.isMesh) return;
            if (node.isSkinnedMesh) {
              node.skeleton.update();
              node.computeBoundingSphere();
            }
            meshes.push(node);
          });
        }
        if (!meshes.length) throw Error("Geometria visível da câmera ausente");
        const materials = new Map();
        for (const mesh of meshes) {
          for (const material of [mesh.material].flat()) {
            if (!materials.has(material))
              materials.set(material, material.side);
            material.side = T.DoubleSide;
          }
        }
        try {
          // Distance along an edge ray is longer than the view-space depth.
          ray.far = Infinity;
          for (const [u, v] of coords) {
            ray.setFromCamera(new T.Vector2(u, v), camera);
            for (const hit of ray.intersectObjects(meshes, false)) {
              const depth = -hit.point.applyMatrix4(camera.matrixWorldInverse)
                .z;
              if (depth < camera.near - 1e-5) {
                clipped.push([p, u, v, hit.object.name, depth, camera.near]);
                break;
              }
            }
          }
        } finally {
          for (const [material, side] of materials) material.side = side;
        }
      }
      return { ticks, coplanar, curbCoplanar, coplanarDoorTrim, clipped };
    }, self);
    if (self) {
      console.log(viewport.width, "self-checkout", result);
      if (
        [result.trimGap, result.stripGap, result.stripHeight].some(
          (gap) => Math.abs(gap) > 0.001,
        )
      )
        failures.push([viewport, "Junção do rodapé e da fita de luz", result]);
      if (result.rimClearance < 0.001)
        failures.push([viewport, "Tampa do leite rente ao gargalo", result]);
      continue;
    }
    const minTicks = Math.min(...result.ticks.map(([, count]) => count));
    console.log(viewport.width, {
      minTicks: Number(minTicks.toFixed(2)),
      coplanarFixtures: result.coplanar.length,
      curbCoplanar: result.curbCoplanar,
      coplanarDoorTrim: result.coplanarDoorTrim,
      clippedRays: result.clipped.length,
    });
    if (minTicks < 2)
      failures.push([viewport, "Folga no Hortifrúti", result.ticks]);
    if (result.coplanar.length)
      failures.push([viewport, "Luminárias", result.coplanar]);
    if (result.curbCoplanar)
      failures.push([viewport, "Guia e calçada no mesmo plano"]);
    if (result.coplanarDoorTrim)
      failures.push([viewport, "Acabamento e batente da porta no mesmo plano"]);
    if (result.clipped.length)
      failures.push([
        viewport,
        "Objeto cortado pelo plano próximo",
        result.clipped,
      ]);
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
