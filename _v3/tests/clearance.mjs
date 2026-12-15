// Dev-only probe: raycast the actual exported meshes along the complete scan,
// bagging and payment travel. Never ship inspection globals in the site.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.route("**/src/stage.js*", async (route) => {
    const r = await route.fetch();
    const code = await r.text();
    const hook = "renderer.render(scene, camera);";
    assert.ok(code.includes(hook));
    await route.fulfill({
      response: r,
      body: code.replace(
        hook,
        `
   if(window.probing){camera.updateMatrixWorld();scene.updateMatrixWorld(true);return;}
   window.rig={draw,scene,camera,till,product,T};
   ` + hook,
      ),
    });
  });
  for (const self of [true, false]) {
    await page.goto("http://127.0.0.1:3220/?review" + (self ? "&self" : ""));
    await page.waitForFunction(() => window.rig && window.review);
    for (const [width, height] of [
      [1366, 768],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const results = await page.evaluate(
        ({ self, width }) => {
          window.review.jump(self ? 7 : 3);
          const { draw, till, product, camera, T } = window.rig;
          const ray = new T.Raycaster(),
            occluded = [],
            near = [];
          const start = 2.6,
            finish = self ? 14 : 10;
          // Envelope includes the tallest package, rim and both handles.
          // The traditional bag is rotated 0.12 rad relative to the counter.
          const inBag = [],
            point = new T.Vector3();
          let sampledHand = 0,
            sampledArm = 0;
          window.probing = true;
          for (let i = Math.round(start * 40); i <= finish * 40; i++) {
            const p = i / 40;
            for (const [yaw, pitch] of [
              [0, 0],
              [-1, 0.85],
              [1, -0.85],
              [1, 0.85],
              [-1, -0.85],
            ]) {
              draw(p, 0, yaw, pitch);
              const meshes = [];
              till.traverseVisible((m) => {
                if (m.isMesh && !m.isInstancedMesh) {
                  if (m.isSkinnedMesh) {
                    m.skeleton.update();
                    m.computeBoundingSphere();
                  } else if (
                    m.geometry.attributes.position.usage === T.DynamicDrawUsage
                  )
                    m.geometry.computeBoundingSphere();
                  meshes.push(m);
                }
              });
              if (
                !yaw &&
                width === 1366 &&
                (self ? p >= 8.12 && p <= 8.94 : p >= 4.18 && p <= 4.8)
              ) {
                for (const mesh of meshes) {
                  if (!["Pegada", "Braco", "Pulseira"].includes(mesh.name))
                    continue;
                  if (mesh.name === "Pegada") sampledHand++;
                  else sampledArm++;
                  for (
                    let n = 0;
                    n < mesh.geometry.attributes.position.count;
                    n++
                  ) {
                    mesh
                      .getVertexPosition(n, point)
                      .applyMatrix4(mesh.matrixWorld);
                    const { x, y, z } = point;
                    const dx = x - 2.48,
                      dz = z + 0.16;
                    const px = (0.99281 * dx + 0.11971 * dz) / 0.93,
                      pz = (-0.11971 * dx + 0.99281 * dz) / 0.93;
                    const hit = self
                      ? x > 0.803 &&
                        x < 2.06 &&
                        z > 0.091 &&
                        z < 0.71 &&
                        y < 2.001 &&
                        y > 1.24
                      : Math.abs(px) < 0.66 &&
                        Math.abs(pz) < 0.62 &&
                        y > 0 &&
                        y < 0.93 * (pz < -0.009 ? 1.65 : 1.51);
                    if (hit) {
                      inBag.push([p, mesh.name, x, y, z]);
                      break;
                    }
                  }
                }
              }
              // Probe the center and the four quadrants. A character's shoulder
              // could cross the edge of the frame while the center stays clear.
              for (const [u, v] of [
                [0, 0],
                [-0.8, 0.75],
                [0.8, 0.75],
                [-0.8, -0.75],
                [0.8, -0.75],
              ]) {
                const screen = new T.Vector2(u, v);
                ray.setFromCamera(screen, camera);
                ray.far = 0.27;
                const wall = ray.intersectObjects(meshes, false)[0];
                if (wall)
                  near.push([
                    p,
                    yaw,
                    pitch,
                    wall.object.name || wall.object.geometry.type,
                    u,
                    v,
                    wall.distance.toFixed(2),
                  ]);
              }
              if (self ? p < 6.78 || p > 8.57 : p < 2.78 || p > 4.51) continue;
              const center = product.position.clone();
              center.y += 0.8 * product.scale.x;
              const dir = center.clone().sub(camera.position);
              ray.far = dir.length() - 0.28 * product.scale.x;
              ray.set(camera.position, dir.normalize());
              const block = ray.intersectObjects(meshes, false)[0];
              if (
                block &&
                block.object.name !== "Pegada" &&
                !block.object.name.startsWith("Unha")
              )
                occluded.push([
                  p,
                  yaw,
                  pitch,
                  block.object.name || block.object.geometry.type,
                  block.distance.toFixed(2),
                ]);
            }
          }
          if (width === 1366 && (!sampledHand || !sampledArm))
            throw Error("Malha da mão ou antebraço ausente");
          window.probing = false;
          const summarize = (arr) => ({
            count: arr.length,
            center: arr.filter((el) => !el[1]).slice(0, 5),
            sample: arr
              .filter((e, i) => !i || arr[i - 1][0] + 0.04 < e[0])
              .slice(0, 10),
          });
          return {
            bag: [inBag.length, inBag[0], inBag.at(-1)],
            near: summarize(near),
            occluded: summarize(occluded),
          };
        },
        { self, width },
      );
      console.log(self, width, JSON.stringify(results));
      if (results.bag[0] || results.near.count || results.occluded.count)
        process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
