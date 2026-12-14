import { fitType } from "./type.js";
import { cardArt } from "./card.js";
import { cartCount, cartScreen, paymentScreen } from "./payment-screen.js";
import { shoppingBag, trayBags } from "./bag.js";
import { receipt, currency } from "./receipt.js";
import { can } from "./can.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { kiosk } from "./kiosk.js";

// One instanced draw for the compact keyboard between the stand and the scanner.
function counterKeyboard() {
  const board = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.68 }),
    1 + 5 * 16 - 5,
  );
  const part = new T.Object3D();
  let n = 0;
  function key(x, z, w, d, y, h, color) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.updateMatrix();
    board.setMatrixAt(n, part.matrix);
    board.setColorAt(n++, new T.Color(color));
  }
  key(0, 0.469, 1.48, 0.39, 0.031, 0.062, 0x1d2628);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 16; col++) {
      const space = row === 4 && col === 4;
      const accent = col === 15 && row >= 3;
      key(
        (col - 7.5 + (space ? 2.5 : 0)) * 0.089,
        0.325 + row * 0.072,
        space ? 0.522 : 0.08,
        0.061,
        0.073,
        0.024,
        accent ? 0x24976f : row === 0 ? 0x526264 : 0x354246,
      );
      if (space) col += 5;
    }
  }
  board.receiveShadow = true;
  return board;
}

function artwork(lines, bg, color) {
  const c = document.createElement("canvas");
  c.width = 768;
  c.height = Math.round((c.width * 0.72) / 1.02);
  const pen = c.getContext("2d");
  pen.fillStyle = bg;
  pen.fillRect(0, 0, c.width, c.height);
  pen.fillStyle = color;
  lines.forEach(([str, y, size]) => {
    fitType(pen, str, size, 684);
    pen.fillText(str, 42, y);
  });
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function place(parent, mesh, pos, scale = 1) {
  parent.add(mesh);
  mesh.position.set(...pos);
  mesh.scale.setScalar(scale);
  return mesh;
}
function panel(parent, pos, w, h, map) {
  return place(
    parent,
    new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    ),
    pos,
  );
}
const smooth = T.MathUtils.smoothstep;
export async function studio(canvas, urls) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.02, 60);
  const gen = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = gen.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.81;
  gen.dispose();
  room.dispose();
  const light = place(
    scene,
    new T.DirectionalLight(0xffedd5, 1.68),
    [-2, 10, 3],
  );
  renderer.shadowMap.enabled = true;
  light.castShadow = true;
  light.shadow.mapSize.setScalar(1024);
  renderer.shadowMap.autoUpdate = false;
  light.shadow.normalBias = 0.009;
  light.shadow.radius = 9;
  renderer.shadowMap.type = T.PCFShadowMap;
  const floor = new T.Mesh(
    new T.PlaneGeometry(30, 30),
    new T.ShadowMaterial({ opacity: 0.16 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const gltf = new GLTFLoader(),
    loader = new T.TextureLoader();
  const models = Promise.all(
    ["monitor", "checkout", "scanner", "payment"].map(
      async (n) => (await gltf.loadAsync("./" + n + ".glb")).scene,
    ),
  );
  const textures = Promise.all(
    urls.map(async (url) => {
      const map = await loader.loadAsync(url);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      return map;
    }),
  );
  const [[monitor, printer, scanner, reader], maps] = await Promise.all([
    models,
    textures,
  ]);
  const glass = scanner.getObjectByName("Smoked_scanner_glass");
  if (glass) {
    glass.material.roughness = 0.16;
    glass.material.metalness = 0.34;
    glass.material.color.setHex(0x242b38);
  }
  const product = can();
  const pdv = new T.Group(),
    self = kiosk();
  scene.add(pdv, self, product, reader);
  const bag = place(pdv, shoppingBag(), [2.48, 0, -0.16], 0.93);
  bag.rotation.y = -0.12;
  place(pdv, monitor, [0, 0, 0]);
  pdv.add(counterKeyboard());
  place(pdv, scanner, [0, 0, 1.12]);
  place(pdv, printer, [-2.16, 0, 0.64], 0.55);
  const screens = [
    panel(pdv, [0, 1.55, 0.005], 3.2, 1.8, maps[15]),
    panel(self, [0, 3.25, 0.01], 1.8, 3.2, maps[16] ?? maps[15]),
  ];
  screens[1].userData.offset = [0, 0.92, -0.12];
  const moving = self.children
    .filter((part) => part.userData.offset)
    .map((part) => ({
      part,
      home: part.position.clone(),
      offset: new T.Vector3(...part.userData.offset),
    }));
  const packed = place(self, bag.clone(), [1.44, 1.25, 0.53], 0.6);
  const groceries = place(self, shoppingBag(true), [1.75, 1.25, 0.53], 0.446);
  let intermediate, previousCount;
  let activeScreen, currentMode, paymentMap, paymentKey;
  const idle = artwork(
    [
      ["Monalisa", 258, 118],
      ["Em espera", 398, 86],
    ],
    "#122e2b",
    "#ffffff",
  );
  const ray = new T.Raycaster();
  function creditHit(clientX, clientY) {
    if (!activeScreen) return false;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (clientX - rect.left)) / rect.width - 1,
        1 - (2 * (clientY - rect.top)) / rect.height,
      ),
      camera,
    );
    const uv = ray.intersectObject(activeScreen, false)[0]?.uv;
    if (!uv) return false;
    return currentMode
      ? uv.x >= 22 / 430 &&
          uv.x <= 211 / 430 &&
          1 - uv.y >= 354 / 765 &&
          1 - uv.y <= 462 / 765
      : uv.x >= 15 / 750 &&
          uv.x <= 169 / 750 &&
          1 - uv.y >= 210 / 422 &&
          1 - uv.y <= 258 / 422;
  }
  let lastPrice,
    waiting = artwork(
      [
        ["Crédito", 117, 63],
        ["Aproxime", 306, 116],
        ["o cartão", 440, 116],
      ],
      "#131918",
      "#ffffff",
    );
  const ok = artwork(
    [
      ["Monalisa", 112, 60],
      ["Aprovado", 335, 133],
      ["Crédito à vista", 470, 64],
    ],
    "#104638",
    "#acffcd",
  );
  const pad = panel(reader, [0, 0.384, -0.52], 1.02, 0.72, waiting);
  pad.rotation.x = -Math.PI / 2;
  const processing = artwork(
    [
      ["Crédito", 112, 59],
      ["Processando", 285, 93],
      ["Aguarde...", 455, 77],
    ],
    "#162634",
    "#ffdb70",
  );
  const outline = new T.Shape();
  const w = 0.69,
    h = 0.45,
    r = 0.095;
  outline.moveTo(-w + r, -h);
  outline.lineTo(w - r, -h);
  outline.quadraticCurveTo(w, -h, w, -h + r);
  outline.lineTo(w, h - r);
  outline.quadraticCurveTo(w, h, w - r, h);
  outline.lineTo(-w + r, h);
  outline.quadraticCurveTo(-w, h, -w, h - r);
  outline.lineTo(-w, -h + r);
  outline.quadraticCurveTo(-w, -h, -w + r, -h);
  const card = place(reader, new T.Group(), [0, 0, 0]);
  const plastic = new T.ExtrudeGeometry(outline, {
    depth: 0.022,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 6,
  });
  place(
    card,
    new T.Mesh(plastic, new T.MeshStandardMaterial({ color: 0xd54814 })),
    [0, -0.011, 0],
  ).rotation.x = -Math.PI / 2;
  const front = new T.ShapeGeometry(outline, 6);
  const { position: vertices, uv } = front.attributes;
  for (let i = 0; i < vertices.count; i++)
    uv.setXY(
      i,
      vertices.getX(i) / (2 * w) + 0.5,
      vertices.getY(i) / (2 * h) + 0.5,
    );
  const label = cardArt();
  place(
    card,
    new T.Mesh(front, new T.MeshBasicMaterial({ map: label })),
    [0, 0.016, 0],
  ).rotation.x = -Math.PI / 2;
  const rows = 48;
  const slip = new T.PlaneGeometry(1, 1, 96, rows);
  const paper = new T.Mesh(
    slip,
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  );
  scene.add(paper);
  let previousOrder, previousFeed;
  function print(order, feed) {
    const { mode } = order;
    if (previousOrder === order && previousFeed === feed) return;
    previousFeed = feed;
    if (previousOrder !== order) {
      previousOrder = order;
      paper.material.map?.dispose();
      const map = new T.CanvasTexture(receipt(order));
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      paper.material.map = map;
    }
    const { position, uv } = slip.attributes;
    const width = mode ? 0.79 : 0.84;
    const length = (width * paper.material.map.image.height) / 900;
    // The leading edge on the counter is the top of the receipt.
    // At the kiosk the leading edge hangs down, so it carries the last printed line.
    for (let row = 0; row <= rows; row++) {
      const t = mode ? row / rows : 1 - row / rows;
      for (let col = 0; col <= 96; col++) {
        const idx = row * 97 + col;
        const d = feed * (length * t + (t === 1 && col % 2 ? 0.009 : 0));
        const y = mode
          ? -d + 0.14 * (1 - Math.exp(-d / 0.14))
          : d - 0.025 * d * d;
        const z = mode
          ? 0.22 * (1 - Math.exp(-d / 0.18)) + 0.065 * d * d
          : 0.12 * d - 0.16 * d * d;
        position.setXYZ(idx, width * (col / 96 - 0.5), y, z);
        uv.setY(idx, mode ? feed * (1 - t) : 1 - feed * (1 - t));
      }
    }
    position.needsUpdate = uv.needsUpdate = true;
    paper.frustumCulled = false;
    paper.position.set(...(mode ? [-1.53, 1.76, 0.26] : [-2.16, 0.873, 0.904]));
  }
  for (const obj of [monitor, printer, scanner, reader, product, paper])
    obj.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
  const beam = place(
    scene,
    new T.Mesh(
      new T.BoxGeometry(0.62, 0.003, 0.012),
      new T.MeshBasicMaterial({ color: 0xff1808 }),
    ),
    [0, 0, 0],
  );
  // Target xyz, yaw, elevation, vertical span, minimum horizontal span
  const shots = [
    [
      [0.25, 1.23, 0.48, 0.28, 0.26, 4.15, 7.1],
      [0, 0.78, 1.14, -0.49, 0.47, 2.26, 2.6],
      [0, 1.55, 0, 0, 0.02, 2.96, 4.05],
      [1.65, 0.22, 0.92, 0.14, 1.18, 2.4, 2.55],
      [-2.16, 1.13, 0.91, -0.21, 0.24, 2.72, 2.6],
    ],
    [
      [0, 2.5, 0, -0.39, 0.13, 5.95, 5.1],
      [0, 1.96, 0.65, 0.29, 0.32, 2.2, 2.4],
      [0, 3.25, 0, 0, 0, 3.72, 2.5],
      [1.35, 3.38, -0.17, 0.38, 1.19, 1.6, 1.65],
      [-1.53, 1.34, 0.42, -0.19, 0.13, 2.15, 2.45],
    ],
  ];
  let width, height, lastShadow, lastFrame;
  function render(
    mode,
    p,
    turn,
    order,
    tour,
    choice = false,
    selected = false,
    storyPosition,
  ) {
    const resize =
      width !== canvas.clientWidth || height !== canvas.clientHeight;
    // During a crossfade the canvas opacity changes while the shot stays still.
    const frame = [
      mode,
      p,
      turn,
      order.mask,
      order.total,
      tour >= 11 && tour < 12 ? 11 : tour,
      choice,
      selected,
      storyPosition > 4 && storyPosition < 7 ? storyPosition : null,
    ].join("/");
    if (!resize && frame === lastFrame) return;
    lastFrame = frame;
    if (resize) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    const pos = tour ?? -1;
    const exploded =
      mode && pos >= 0 ? smooth(pos, 0, 1) * (1 - smooth(pos, 1, 1.54)) : 0;
    let packingProgress = 0;
    if (mode) {
      for (const { part, home, offset } of moving)
        part.position.copy(home).addScaledVector(offset, exploded);
      // Start packing after the first scan and after the exploded view has closed.
      const progress =
        pos < 0
          ? 9
          : pos >= 14
            ? 0
            : pos <= 2
              ? smooth(pos, 1.55, 2)
              : pos <= 3
                ? 1 + smooth(pos, 2.5, 3)
                : Math.min(9, 2 + 7 * (pos - 3));
      packingProgress = progress;
      trayBags(packed, groceries, progress);
    }
    self.visible = !!mode;
    pdv.visible = !mode;
    screens[mode].material.map =
      maps[
        p < 0.965 ? 15 + mode : mode * 4 + (p < 2.48 ? 1 : p < 3.65 ? 2 : 3)
      ];
    if (mode && pos >= 0) {
      const step = Math.round(pos);
      const mapIndex =
        (step < 2 && pos < 1.24) || step === 15
          ? 4
          : pos < 1.55
            ? 19
            : step === 2
              ? 17
              : step === 3
                ? 18
                : step === 4 || (step === 5 && p < 0.965)
                  ? 16
                  : step === 6 || step === 5
                    ? 5
                    : step < 10
                      ? 6
                      : 7;
      screens[1].material.map = maps[mapIndex] ?? maps[16];
      if (pos >= 3 && pos <= 4) {
        const count = cartCount(pos);
        if (count !== previousCount) {
          intermediate?.dispose();
          intermediate = null;
          if (count > 2 && count < 9) {
            intermediate = new T.CanvasTexture(
              cartScreen(maps[16].image, count),
            );
            intermediate.colorSpace = T.SRGBColorSpace;
            intermediate.anisotropy = 4;
          }
          previousCount = count;
        }
        screens[1].material.map = intermediate ?? maps[count === 2 ? 18 : 16];
      }
    }
    const paymentVisible = choice || (selected && p < 3.65);
    activeScreen = choice && !selected ? screens[mode] : null;
    currentMode = mode;
    if (paymentVisible) {
      const key = [mode, order.total, selected].join("/");
      if (key !== paymentKey) {
        paymentMap?.dispose();
        paymentMap = new T.CanvasTexture(
          paymentScreen(maps[mode * 4 + 2].image, mode, order, selected),
        );
        paymentMap.colorSpace = T.SRGBColorSpace;
        paymentMap.anisotropy = 4;
        paymentKey = key;
      }
      screens[mode].material.map = paymentMap;
    }
    const i = Math.min(3, Math.floor(p)),
      a = shots[mode][i],
      b = shots[mode][i + 1];
    let [x, y, z, yaw, up, v, h] = a.map((n, j) =>
      T.MathUtils.lerp(n, b[j], smooth(p, i === 3 ? 3.76 : i, i + 1)),
    );
    // Reframe directly between the cart and the full kiosk, without the scanner close-up.
    if (mode && pos >= 3 && pos <= 4) {
      const wide = smooth(pos, 3.4, 4);
      const end = shots[1][0].map((value, k) =>
        T.MathUtils.lerp(value, shots[1][1][k], smooth(0.12, 0, 1)),
      );
      [x, y, z, yaw, up, v, h] = shots[1][2].map((value, k) =>
        T.MathUtils.lerp(value, end[k], wide),
      );
    }
    if (mode && pos >= 1 && pos < 4) {
      const packing = smooth(pos, 1.2, 1.85) * (1 - smooth(pos, 3.4, 4));
      y -= 0.34 * packing;
      x += 0.32 * packing;
      v += 0.74 * packing;
      h += 1.49 * packing;
    }
    // Keep both the rim of the bag and the can in frame until the handoff.
    if (!mode || pos < 0 || (pos > 5 && pos < 6)) {
      const follow = smooth(p, 1.12, 1.49) * (1 - smooth(p, 1.76, 2));
      x += follow * (mode ? 0.56 : 1.31);
      y -= follow * (mode ? 0.47 : 0.12);
      h += follow * (mode ? 0.35 : 1.24);
      v += follow * (mode ? 0.32 : 0.64);
    }
    if (storyPosition !== undefined) {
      // Follow the prices already printed on the Flutter capture, without changing their values.
      const s = storyPosition;
      if (!mode) {
        const detail = smooth(s, 4.14, 4.94) * (1 - smooth(s, 5.03, 5.62));
        x += 0.76 * detail;
        y -= 0.18 * detail;
        yaw -= 0.12 * detail;
        v -= 1.05 * detail;
        h -= 1.37 * detail;
      } else {
        const qty = smooth(s, 2, 2.83) * (1 - smooth(s, 3.02, 3.63));
        const amount = smooth(s, 6.13, 6.57) * (1 - smooth(s, 6.58, 7));
        y += 0.24 * qty - 0.45 * amount;
        x += 0.18 * amount;
        yaw += 0.1 * qty - 0.09 * amount;
        v -= 0.38 * qty + 0.72 * amount;
        h -= 0.38 * qty + 0.35 * amount;
      }
    }
    const dist =
      Math.max(v + exploded * 1.3, (h + exploded * 2.7) / camera.aspect) /
      0.5735;
    camera.position
      .setFromSphericalCoords(
        dist,
        Math.PI / 2 - up,
        yaw + turn + exploded * 0.65,
      )
      .add(new T.Vector3(x, y, z));
    camera.lookAt(x, y, z);
    const pass = smooth(p, 0.32, 1.68);
    // Carry the can in front of the reader, then lower it into the open rear slot.
    const pack = smooth(p, 1.06, 1.76);
    const start = mode ? 1.44 : 0.01;
    const size = mode ? 0.87 : 1;
    const destination = (mode ? packed : bag).localToWorld(
      new T.Vector3(0, 0.72, -0.18),
    );
    const approach = smooth(pack, 0, 0.33);
    const across = smooth(pack, 0.16, 0.59);
    const back = smooth(pack, 0.57, 0.85);
    const lower = smooth(pack, 0.85, 1);
    const lift = mode ? 2.31 : 1.85;
    product.position.set(
      -1.08 * (1 - Math.min(1, pass * 2)) + destination.x * across,
      T.MathUtils.lerp(
        start + 0.33 * Math.sin(Math.min(0.5, pass) * Math.PI),
        lift,
        approach,
      ) +
        (destination.y - lift) * lower,
      T.MathUtils.lerp(
        T.MathUtils.lerp(mode ? 0.72 : 1.22, mode ? 1.09 : 1.98, approach),
        destination.z,
        back,
      ),
    );
    const arrival = mode ? smooth(p, 0.25, 0.8) : 1;
    product.scale.setScalar(
      T.MathUtils.lerp(size, mode ? 0.282 : 0.67, approach) * arrival,
    );
    product.visible =
      arrival > 0 && (!mode || pos < 0 || (pos >= 4 && pos < 12));
    product.rotation.set(
      0,
      T.MathUtils.lerp(
        mode ? 0.34 : 0.32 - 0.75 * smooth(p, 0.22, 0.96),
        0.14,
        across,
      ),
      -0.13 * Math.sin(pass * Math.PI) * (1 - approach),
    );
    beam.visible = p > 0.84 && p < 1.24;
    beam.position.set(0, mode ? 1.424 : 0.163, mode ? 0.61 : 1.1);
    reader.position.set(...(mode ? [1.35, 3.2, -0.14] : [1.62, 0, 0.92]));
    reader.position.x += exploded * 1.54;
    reader.position.y += exploded * 0.45;
    reader.scale.setScalar(mode ? 0.47 : 0.58);
    if (selected && lastPrice !== order.total) {
      lastPrice = order.total;
      waiting.dispose();
      waiting = artwork(
        [
          [currency(order.total), 136, 105],
          ["Aproxime", 304, 113],
          ["o cartão", 444, 113],
        ],
        "#131918",
        "#ffffff",
      );
    }
    const tap = smooth(p, 2.65, 3.18) - smooth(p, 3.23, 3.38);
    card.visible = selected && tap > 0;
    card.position.set(2.25 - 2.18 * tap, 1.24 - 0.74 * tap, 0.29);
    card.rotation.set(-0.15, -0.28, 0.18 * (1 - tap));
    pad.material.map = !selected
      ? idle
      : p >= 3.51
        ? ok
        : p >= 3.18
          ? processing
          : waiting;
    canvas.dataset.pinpad = !selected
      ? "idle"
      : p >= 3.51
        ? "approved"
        : p >= 3.18
          ? "processing"
          : "present";
    canvas.dataset.amount = String(order.total);
    const feed = smooth(p, 3.81, 4);
    paper.visible = feed > 0;
    if (paper.visible) print(order, feed);
    if (mode && pos >= 0) {
      light.position.x = -2 + 3.8 * Math.max(0, 1 - Math.abs(pos - 0.6));
      screens[1].material.color.setScalar(0.9 + 0.1 * Math.min(1, pos * 2));
    } else light.position.x = -2;
    // Camera motion and screen changes alone do not affect the shadow map.
    const shadow = [
      mode,
      exploded,
      light.position.x,
      packingProgress,
      product.visible ? Math.min(p, 1.76) : -1,
      card.visible ? tap : 0,
      feed,
    ].join("/");
    if (shadow !== lastShadow) {
      lastShadow = shadow;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  render.paymentPreview = () => paymentMap?.image.toDataURL();
  render.creditHit = creditHit;
  return render;
}
