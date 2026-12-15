import { chromium } from "@playwright/test";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1500, height: 800 } });
  await p.goto("http://127.0.0.1:3220/?review&fallback");
  await p.evaluate(async () => {
    document.body.innerHTML =
      '<canvas style="display:block;width:1500px;height:800px"></canvas>';
    const T = await import("/node_modules/.vite/deps/three.js");
    const { GLTFLoader } =
      await import("/node_modules/three/examples/jsm/loaders/GLTFLoader.js");
    const { MeshoptDecoder } =
      await import("/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js");
    const source = (
      await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync("/cashier.glb")
    ).scene;
    const r = new T.WebGLRenderer({
      canvas: document.querySelector("canvas"),
      antialias: true,
      preserveDrawingBuffer: true,
    });
    r.setSize(3000, 1600, false);
    r.setScissorTest(true);
    const stage = new T.Scene(),
      cam = new T.OrthographicCamera(-0.222, 0.222, 0.237, -0.237, 0.01, 8);
    stage.background = new T.Color(0xede7dd);
    stage.add(new T.HemisphereLight(0xfff9eb, 0xffdec8, 1.67));
    for (const [x, y, z, color, intensity] of [
      [-1, 1.4, 1.42, 0xffeddd, 1.92],
      [1.3, 1, -2, 0xffdbb0, 2.3],
      [2, 0.25, 1, 0xb3e5f2, 0.53],
    ]) {
      const l = new T.DirectionalLight(color, intensity);
      l.position.set(x, y, z);
      stage.add(l);
    }
    const body = new T.Group(),
      pivot = new T.Group(),
      face = new T.Group();
    stage.add(body);
    body.add(pivot);
    pivot.add(face);
    pivot.position.set(0, 1.395, 0.005);
    face.position.set(0, -1.395, -0.005);
    for (const [row, n] of [4, 3].entries()) {
      const shirt = source
          .getObjectByName(n === 4 ? "Operator" : "Buyer")
          .clone(),
        head = source.getObjectByName("Head_" + n).clone();
      body.add(shirt);
      face.add(head);
      for (const [i, [angle, tilt]] of [
        [0, 0],
        [0.71, 0.065],
        [1.57, 0],
        [1.48, 0.35],
      ].entries()) {
        pivot.rotation.x = tilt;
        cam.position.set(
          -Math.sin(angle) * 2,
          1.548,
          Math.cos(angle) * 2 + 0.066,
        );
        cam.lookAt(0, 1.548, 0.066);
        r.setViewport(i * 750, (1 - row) * 800, 750, 800);
        r.setScissor(i * 750, (1 - row) * 800, 750, 800);
        r.render(stage, cam);
      }
      body.remove(shirt);
      face.remove(head);
    }
  });
  await p.screenshot({
    path: process.env.OUT + "/v3-retratos.jpg",
    quality: 96,
  });
} finally {
  await b.close();
}
