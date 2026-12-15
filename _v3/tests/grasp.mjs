import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.route("**/src/stage.js*", async (route) => {
    const r = await route.fetch();
    await route.fulfill({
      response: r,
      body: (await r.text()).replace(
        "renderer.render(scene, camera);",
        "window.probe={draw,scene,product,till,T};if(window.skip){scene.updateMatrixWorld(true);return;}renderer.render(scene, camera);",
      ),
    });
  });
  await page.route("**/src/cashier.js*", async (route) => {
    const r = await route.fetch();
    await route.fulfill({
      response: r,
      body: (await r.text()).replace(
        "hand.position.copy(center);",
        "window.wristAngle=direction.angleTo(forearm)*180/Math.PI;window.torso=body;window.armTest = [A.distanceTo(B),B.distanceTo(W),A.distanceTo(W),body.rotation.x];hand.position.copy(center);",
      ),
    });
  });
  for (const self of [true, false]) {
    await page.goto("http://127.0.0.1:3220/?review" + (self ? "&self" : ""));
    await page.waitForFunction(() => window.probe && window.review);
    const data = await page.evaluate((self) => {
      const { draw, product, till, T } = window.probe;
      window.skip = true;
      const palm = till.getObjectByName("Pegada"),
        pt = new T.Vector3(),
        q = new T.Matrix4();
      const torsoHits = [],
        entries = [],
        fail = [];
      let maxAngle = 0,
        maxRadius = 0;
      const range = self ? [700, 895] : [256, 485];
      if (self)
        for (const p of [2.19, 2.2, 2.21, 2.31, 2.4, 2.6, 2.49, 2.22, 2.2]) {
          draw(p, 0);
          if (p >= 2.2 && product.visible !== till.visible)
            throw Error("Lata sem cliente");
          if (
            p === 2.2 &&
            document.getElementById("scene").style.opacity !== "0"
          )
            throw Error("Corte visível");
        }
      for (let i = range[0]; i <= range[1]; i++) {
        const p = i / 100;
        draw(p, 0);
        q.copy(product.matrixWorld).invert().multiply(palm.matrixWorld);
        let min = 1;
        for (let n = 0; n < palm.geometry.attributes.position.count; n++) {
          palm.getVertexPosition(n, pt).applyMatrix4(q);
          if (pt.y > 0.04 && pt.y < 1.06)
            min = Math.min(min, Math.hypot(pt.x, pt.z));
        }
        if (self) {
          const arm = till.getObjectByName("Braco");
          const cuff = till.getObjectByName("Pulseira");
          maxAngle = Math.max(maxAngle, window.wristAngle);
          if (window.wristAngle > 26)
            throw Error("Dobra excessiva do pulso em " + p);
          // Check both skin surfaces in wristband coordinates, including
          // the bevels. The outer radius goes from 31 mm to 36.6 mm.
          for (const mesh of [arm, palm]) {
            q.copy(cuff.matrixWorld).invert().multiply(mesh.matrixWorld);
            for (let j = 0; j < mesh.geometry.attributes.position.count; j++) {
              mesh.getVertexPosition(j, pt).applyMatrix4(q);
              if (Math.abs(pt.y) > 0.014) continue;
              const radius = Math.hypot(pt.x, pt.z);
              maxRadius = Math.max(radius, maxRadius);
              if (radius > 0.031)
                throw Error(
                  "Pele atravessa pulseira em " + p + " raio " + radius,
                );
            }
          }
          q.copy(window.torso.matrixWorld).invert().multiply(arm.matrixWorld);
          // Conservative cross sections of the fitted shirt below the sleeve.
          // The first ring is the seam inside the sleeve.
          for (let j = 40; j < arm.geometry.attributes.position.count; j++) {
            pt.fromBufferAttribute(
              arm.geometry.attributes.position,
              j,
            ).applyMatrix4(q);
            const { x, y, z } = pt;
            if (y < 0.835 || y > 1.235) continue;
            const a = 0.166 + 0.032 * Math.min(1, Math.abs(y - 1.03) / 0.18);
            const d = 0.116 + 0.022 * Math.min(1, Math.abs(y - 1.03) / 0.18);
            if ((x / a) ** 2 + ((z - 0.004) / d) ** 2 < 1) {
              torsoHits.push([p, j, x, y, z].map((v) => +v.toFixed(3)));
              break;
            }
          }
        }
        const row = [p, ...window.armTest, min].map((x) => +x.toFixed(4));
        if (min < 0.235) fail.push(row);
        const length = self ? 0.29 : 0.286;
        if (
          window.armTest.slice(0, 2).some((x) => Math.abs(x - length) > 0.0001)
        )
          throw Error("Braço deformado " + row);
        if (self && Math.abs(window.armTest[3]) > 0.04)
          throw Error("Inclinação excessiva " + row);
        entries.push(row);
      }
      return {
        wrist: self ? { maxAngle, maxRadius } : undefined,
        torso: [torsoHits.length, torsoHits[0], torsoHits.at(-1)],
        count: entries.length,
        fail: fail.length,
        issues: fail.slice(0, 5),
        worst: entries.sort((a, b) => a[5] - b[5])[0],
        longest: entries.sort((a, b) => b[3] - a[3])[0],
      };
    }, self);
    console.log(self, JSON.stringify(data));
    assert.equal(data.torso[0], 0, "Braço cruza o tronco");
    assert.equal(data.fail, 0, "Malha da mão dentro da parede da lata");
  }
} finally {
  await browser.close();
}
