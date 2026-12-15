import { cashier } from "./cashier.js";
import { settlement } from "./settlement.js";
import { selfCheckout } from "./self.js";
import { arm, pickup } from "./grip.js";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { batch, pi, add, shade, rnd, texture } from "./parts.js";
import { market } from "./market.js";
import { facade } from "./facade.js";
import { makeBody } from "./cast.js";
import { can } from "./monstruoso.js";
import { checkout } from "./checkout.js";
const { smoothstep: ease, lerp } = T.MathUtils;
// Hermite spline with nonuniform key times. Use one clock in both directions.
function track(t, keys) {
  const i = keys.findIndex(([k]) => k >= t);
  if (i < 1) return keys[i === 0 ? 0 : keys.length - 1].slice(1);
  const b = keys[i - 1],
    c = keys[i],
    a = keys[i - 2] || b,
    d = keys[i + 1] || c,
    h = c[0] - b[0],
    u = (t - b[0]) / h;
  return b.slice(1).map((v, j) => {
    j++;
    const tangent = (a, b, c) =>
      (c[j] - b[j]) * (b[j] - a[j]) <= 0 ? 0 : (c[j] - a[j]) / (c[0] - a[0]);
    return (
      lerp(v, c[j], u * u * (3 - 2 * u)) +
      h * u * (1 - u) * ((1 - u) * tangent(a, b, c) - u * tangent(b, c, d))
    );
  });
}
function actors(s, hand, bodies) {
  const list = [
    [-2, 5.2, 2.71],
    [0.43, -3.3, -2.96],
    [-0.93, -8.13, -1.57],
    [1.1, -6.255, 1.57],
    [-0.44, -11.22, 0],
  ];
  const people = list.map(([x, z, rot], i) => {
    const person = add(s, new T.Group(), x, 0, z, 1, rot);
    const body = makeBody(bodies, i);
    body.traverse((part) => (part.castShadow = false));
    // Keep one rig and one face for the entire continuous dolly, including reverse scroll.
    person.add(body);
    return { person, body, contact: shade(s, x, z, 0.92, 0.58), x, z };
  });
  const reach = arm(s, people[3].person, hand);
  return (p, time) =>
    people.forEach(({ person: m, body, contact, x, z }, i) => {
      m.visible = i !== 0 || p < 1.05;

      if (i < 2) {
        const path = ease(p, 0, i ? 1.09 : 1.24);
        const approach = i
          ? 0.87 * ease(time, -0.2, 8.4)
          : 0.435 * ease(time, -0.2, 3.95);
        const step = path + approach * (1 - path);
        const distance = i ? 8.43 : 7.68;
        const travel = distance * step + (i ? 0 : 2.12 * ease(step, 0.67, 1));
        const stride = Math.sin(travel * 6.05) * (1 - ease(step, 0.9, 1));
        m.position.z = z - step * distance;
        m.position.x = i
          ? x + 0.52 * ease(step, 0.83, 1)
          : x + 1.35 * ease(step, 0, 0.54) - 3.35 * ease(step, 0.67, 1);
        m.rotation.y = i
          ? -3.11 + 0.53 * ease(step, 0.88, 1)
          : 2.71 +
            0.43 * ease(step, 0.25, 0.54) +
            1.54 * ease(step, 0.665, 0.84);
        body.userData.pose(stride, Math.cos(travel * 6.05));
        contact.position.z = m.position.z;
        contact.position.x = m.position.x;
      }
      m.scale.y = 1 + Math.sin(i + time * 1.7) * 0.002;
      if (i === 2 || i === 4)
        m.rotation.y = list[i][2] + 0.12 * Math.sin(time * 0.97 + i);
      if (i === 3) {
        const take = ease(p, 1.64, 1.94);
        m.scale.y = 1;
        m.position.x = x - 0.479 * take;
        m.position.z = z - 0.09 * take;
        reach(p);
        contact.position.x = m.position.x;
        contact.position.z = m.position.z;
      }
    });
}
const breathe = () =>
  globalThis.scheduler?.yield?.() ??
  new Promise((resolve) => setTimeout(resolve, 0));
export async function stage(canvas, self = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.015, 100);
  // Three still walks invisible trees for matrix updates. These sets
  // have no shared bones. Refresh the whole set on its first visible frame.
  class SetGroup extends T.Group {
    updateMatrixWorld(force) {
      if (this.visible) super.updateMatrixWorld(force);
    }
  }
  const exterior = add(scene, new SetGroup()),
    interior = add(scene, new SetGroup()),
    till = add(scene, new SetGroup()),
    cast = add(scene, new SetGroup());
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const model = async (name) =>
    (await loader.loadAsync("./" + name + ".glb")).scene;
  const opening = Promise.all(
    [
      "grip",
      "figurantes",
      "trees",
      "produce",
      "cars",
      "entrada",
      "monstruoso",
      "products",
      "front",
    ].map(model),
  );
  const env = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  env.dispose();
  pmrem.dispose();
  scene.environmentIntensity = 0.38;
  const sky = texture(512, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 185);
    g.addColorStop(0, "#e89765");
    g.addColorStop(0.41, "#ffce8f");
    g.addColorStop(1, "#fff1ce");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 384);
    const sun = c.createRadialGradient(215, 58, 0, 215, 58, 183);
    sun.addColorStop(0, "#fffde5");
    sun.addColorStop(1, "#ffdd8500");
    c.fillStyle = sun;
    c.fillRect(0, 0, 512, 384);
  });
  scene.background = sky;
  scene.fog = new T.FogExp2(0xffdeaf, 0.021);
  const sun = add(scene, new T.DirectionalLight(0xffd197, 2.21), 10, 5.45, 8);
  const ambient = add(scene, new T.HemisphereLight(0xf1f8ff, 0xe9c4a9, 1.43));
  const rim = add(scene, new T.DirectionalLight(0xb2e6ff, 1.09), -3, 5, -4);
  const warm = add(scene, new T.PointLight(0xffd89f, 20, 11), 1.68, 3.54, -4.9);
  const edge = add(scene, new T.PointLight(0x91e2ff, 10, 8), -0.9, 2.9, -8.4);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    bottom: -9,
    top: 9,
    near: 0.1,
    far: 35,
  });
  sun.shadow.mapSize.setScalar(canvas.clientWidth < 700 ? 1024 : 2048);
  sun.shadow.bias = -0.00034;
  sun.shadow.normalBias = 0.021;
  sun.shadow.radius = 4;
  const [
    hand,
    bodies,
    trees,
    fruit,
    vehicles,
    entrance,
    cans,
    models3d,
    front,
  ] = await opening;
  await document.fonts.ready;
  const illuminate = market(interior, fruit, models3d, cans);
  await breathe();
  const move = actors(cast, hand, bodies),
    product = add(scene, can(cans));
  const condensation = new T.InstancedMesh(
    new T.SphereGeometry(1, 7, 5),
    new T.MeshStandardMaterial({
      color: 0xe4f9ff,
      roughness: 0.07,
      metalness: 0.56,
      opacity: 0.48,
      transparent: true,
    }),
    135,
  );
  const m = new T.Object3D();
  for (let j = 0; j < condensation.count; j++) {
    const a = rnd() * pi * 2,
      v = 0.002 + rnd() ** 3 * 0.008;
    m.position.set(
      0.235 * Math.cos(a),
      0.11 + 0.91 * rnd(),
      0.235 * Math.sin(a),
    );
    m.scale.set(v, v * 1.31, v);
    m.updateMatrix();
    condensation.setMatrixAt(j, m.matrix);
  }
  product.add(condensation);
  product.traverse((m) => {
    if (m.material) m.material.fog = false;
  });
  const studio = texture(512, 512, (c) => {
    const g = c.createRadialGradient(330, 220, 0, 300, 260, 330);
    g.addColorStop(0, "#247a64");
    g.addColorStop(0.55, "#09413d");
    g.addColorStop(1, "#052321");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
  });

  await breathe();
  const animateFront = facade(exterior, front, trees, vehicles, entrance);
  let sale, serve, settle;
  // Upload each unique print/label once, yielding between batches instead
  // of sending all canvas bitmaps on a single frame at the first close-up.
  async function prepareGraphics(root) {
    const maps = new Set();
    root.traverse(({ material }) => {
      if (material?.map?.image) maps.add(material.map);
    });
    const shaders = renderer.compileAsync(root, camera, scene);
    let batchStart = performance.now();
    for (const map of maps) {
      renderer.initTexture(map);
      if (performance.now() - batchStart > 6) {
        if (root === till) await new Promise(requestAnimationFrame);
        else await breathe();
        batchStart = performance.now();
      }
    }
    await shaders;
  }
  async function prepareTill() {
    const tl = new T.TextureLoader();
    const [staff, groceries, equipment, screens] = await Promise.all([
      model("cashier"),
      self ? null : model("groceries"),
      Promise.all(
        (self ? ["totem"] : ["station", "thermal", "pad-plus"]).map(model),
      ),
      Promise.all(
        (self ? [] : ["pdvAntes", "pdv1-7"]).map(async (name) => {
          const map = await tl.loadAsync("./screens/" + name + ".png");
          map.colorSpace = T.SRGBColorSpace;
          map.anisotropy = 8;
          return map;
        }),
      ),
    ]);
    await breathe();
    sale = self
      ? await selfCheckout(till, equipment[0], staff, hand, track)
      : checkout(till, equipment, screens, groceries);
    await breathe();
    serve = self ? sale.serve : cashier(till, staff, hand);
    settle = await settlement(
      till,
      self,
      sale.screen,
      sale.terminal,
      sale.setScreen,
    );
    await new Promise(requestAnimationFrame);
    await prepareGraphics(till);
  }
  // Avoid a visible cut between the two sets. Render a common studio backdrop while the camera changes scale.
  const shadow = shade(till, 0, 1, 1, 0.68, 0.036);
  let width,
    height,
    ratio,
    narrow,
    dpr,
    motionDpr,
    stillDpr,
    lastTill,
    phone,
    wasStreet,
    fade = 0;
  function resize() {
    // The poster fills the CSS viewport, excluding the Windows scrollbar.
    // Use that same rectangle for projection, drawing buffer and picking.
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = width / height;
    phone = matchMedia("(max-aspect-ratio: 10/11)").matches;
    narrow = !phone && !matchMedia("(min-aspect-ratio: 77/50)").matches;
    const budget = Math.sqrt(3650000 / (width * height));
    motionDpr = Math.min(
      Math.max(devicePixelRatio, phone ? 1.3 : 1.35),
      1.75,
      budget,
    );
    stillDpr = Math.min(Math.max(devicePixelRatio, motionDpr), 3, budget);
    dpr = motionDpr;
    renderer.setDrawingBufferSize(width, height, dpr);
    camera.aspect = ratio;
  }
  resize();
  const glow = new T.Color(0x073c37);
  const foliage = exterior.children.filter(
    (obj) => obj.name === "Canopy" || obj.name === "Border",
  );
  function draw(p, time, yaw = 0, pitch = 0, portraitFrame) {
    const pay = p >= 2.2,
      split = ease(p, 1.745, 1.959) - ease(p, 2.25, 2.82);
    // The studio close-up is isolated from the shop fog. Fade it out before
    // switching scale, then reveal the held can with the customer and totem.
    const held = self && pay;
    if (self) {
      const next = ease(p, 2.055, 2.2) - ease(p, 2.2, 2.49);
      if (next !== fade) {
        fade = next;
        renderer.domElement.style.opacity = fade ? String(1 - fade) : "";
      }
    }
    exterior.visible = p < 0.92;
    interior.visible = !pay && split < 0.9999;
    cast.visible = p < 1.95;
    till.visible = pay && (self || split < 0.9999);
    if (exterior.visible) {
      animateFront(p, time);
      // At the door both rows of trees are behind the camera. Their instanced bounds span the street.
      for (const item of foliage) item.visible = p < 0.51;
    }
    if (cast.visible) {
      move(p, time);
      illuminate(p);
    }
    condensation.visible =
      p > 1.19 && (p < 4.55 || (self && p > 7.1 && p < 8.5));
    if (lastTill !== pay || wasStreet !== exterior.visible) {
      wasStreet = exterior.visible;
      lastTill = pay;
      renderer.shadowMap.needsUpdate = true;
    }
    sun.intensity =
      lerp(3.05, 0.18, ease(p, 0.25, 0.76)) + 1.37 * ease(p, 1.8, 2);
    warm.intensity = pay
      ? 6.4
      : 13 + 6 * ease(p, 0.52, 1.12) - 11 * ease(p, 1.23, 1.6);
    warm.position.set(
      ...(pay
        ? self
          ? [0.6, 4.46, 2.83]
          : [-2.15, 3.4, 2.83]
        : [0.42, 3.61, -4.31]),
    );
    edge.intensity = pay ? 7 : 14;
    edge.position.set(
      ...(pay
        ? self
          ? [2.14, 4.51, -1.23]
          : [1.12, 2.68, -1.23]
        : [-0.3, 2.7, -8.3]),
    );
    if (self && pay) {
      warm.intensity =
        4.4 - 3 * ease(p, 10.32, 10.94) + 3 * ease(p, 12.46, 12.86);
      sun.intensity = 1.38;
    }
    rim.intensity = 0.83 + 0.74 * ease(p, 1.33, 1.89);
    renderer.toneMappingExposure =
      0.99 - 0.09 * ease(p, 0.2, 0.94) + 0.08 * ease(p, 1.8, 2);
    scene.environmentIntensity = 0.285 + 0.14 * ease(p, 1.88, 2);
    ambient.intensity = 1.18 + 0.21 * ease(p, 0.41, 1);
    scene.background = split > 0.998 && !held ? studio : pay ? glow : sky;
    scene.fog.color
      .setHex(pay ? 0x072f2d : 0xffd298)
      .lerp(glow, Math.min(1, split * 1.89));
    scene.fog.density = 0.012 + split ** 3 * (pay ? 1.54 : 8.8);
    if (held) scene.fog.density = 0.012;
    // Product moves from the actual shelf to the isolated hero shot, then lands on the belt.
    const a = phone ? 0 : 0.17;
    let [x, y, z, tx, ty, tz, fov, offX, offY] = track(p, [
      [
        0,
        phone ? 1.6 : 3.88,
        phone ? 1.67 : 2.18,
        phone ? 17 : 18.22,
        0,
        3.17,
        1.1,
        phone ? 64 : 38,
        phone ? 0 : 0.196,
        phone ? -0.176 : -0.026,
      ],
      [
        0.31,
        0.73,
        1.76,
        9.1,
        0,
        2.12,
        0.33,
        phone ? 61 : 45,
        a * 0.39,
        phone ? -0.12 : 0,
      ],
      [0.63, 0, 1.6, 2, 0, 1.47, -4, phone ? 65 : 57, 0, 0],
      [1, 0, 1.54, -1.83, 0, 1.64, -9, phone ? 77 : 69, 0, phone ? -0.1 : 0],
      [
        1.31,
        0.14,
        1.52,
        -4.16,
        1.34,
        1.46,
        -6.12,
        phone ? 66 : 54,
        a * 0.47,
        phone ? -0.14 : 0,
      ],
      [
        1.46,
        1.045,
        1.78,
        -4.9,
        1.69,
        1.49,
        -6.015,
        phone ? 62 : 48,
        a,
        phone ? -0.14 : 0,
      ],
      [
        1.61,
        1.276,
        1.71,
        -5.426,
        1.7,
        1.47,
        -5.99,
        phone ? 53 : 36,
        a,
        phone ? -0.16 : 0,
      ],
      [
        1.774,
        1.038,
        1.639,
        -5.61,
        1.477,
        1.476,
        -5.99,
        phone ? 54 : 35,
        a,
        phone ? -0.16 : 0,
      ],
      [
        2,
        0.801,
        1.518,
        -5.99,
        1.196,
        1.479,
        -5.99,
        phone ? 72 : 46,
        a,
        phone ? -0.177 : 0,
      ],
      [
        2.2,
        0.801,
        1.518,
        -5.99,
        1.196,
        1.479,
        -5.99,
        phone ? 72 : 46,
        a,
        phone ? -0.177 : 0,
      ],
    ]);
    let [cx, cy, cz, s] = pickup(p);
    if (pay && !self) {
      [x, y, z, tx, ty, tz, fov, offX, offY] = track(p, [
        [
          2.2,
          -1.48,
          0.835,
          3.41,
          -1.48,
          0.635,
          1.44,
          phone ? 72 : 46,
          a,
          phone ? -0.177 : 0,
        ],
        [
          2.83,
          -8.7,
          3.55,
          5,
          0,
          0.95,
          0.43,
          phone ? 93 : 50,
          phone ? 0.025 : a * 0.9,
          phone ? -0.124 : 0,
        ],
        [
          3,
          -8.56,
          3.34,
          4.86,
          0,
          0.95,
          0.43,
          phone ? 93 : 50,
          phone ? 0.025 : a * 0.9,
          phone ? -0.124 : 0,
        ],
        [
          3.45,
          -4.97,
          2.63,
          4.15,
          -0.65,
          0.82,
          1.26,
          phone ? 71 : 45,
          a * 0.62,
          phone ? -0.13 : 0,
        ],
        [
          3.93,
          -0.78,
          2.21,
          2.65,
          0,
          0.81,
          1.12,
          phone ? 79 : 47,
          a * 0.62,
          phone ? -0.14 : 0,
        ],
        [
          4.18,
          -0.92,
          2.8,
          3.19,
          0.82,
          1.56,
          0.75,
          phone ? 77 : 51,
          a * 0.67,
          phone ? -0.14 : 0,
        ],
        [
          4.32,
          -0.64,
          3.26,
          4.21,
          1.67,
          1.69,
          0.43,
          phone ? 71 : 50,
          a * 0.59,
          phone ? -0.14 : 0,
        ],
        [
          4.53,
          -0.36,
          3.72,
          3.79,
          2.39,
          1.41,
          0.17,
          phone ? 78 : 44,
          a * 0.54,
          phone ? -0.1 : 0,
        ],
        [
          4.81,
          0.01,
          1.55,
          4.57,
          0,
          1.55,
          0,
          phone ? 82 : 39,
          0,
          phone ? -0.135 : 0,
        ],
        [
          5,
          0,
          1.55,
          Math.max(3.67, 4.93 / ratio),
          0,
          1.55,
          0,
          40,
          0,
          phone ? -0.132 : 0,
        ],
        [
          5.55,
          0,
          1.55,
          Math.max(3.7, 4.93 / ratio),
          0,
          1.55,
          0,
          40,
          0,
          phone ? -0.12 : 0,
        ],
        [
          6,
          0,
          1.55,
          phone ? 3.86 / ratio : Math.max(3.9, 7.55 / ratio),
          0,
          1.55,
          0,
          phone ? 52 : 43,
          a * 1.15,
          phone ? -0.111 : 0,
        ],
        [
          6.44,
          -0.14,
          1.51,
          phone ? 3.8 / ratio : Math.max(3.77, 7.55 / ratio),
          -0.05,
          1.54,
          0,
          phone ? 52 : 43,
          a * 1.15,
          phone ? -0.111 : 0,
        ],
        [
          6.62,
          -3.14,
          3.75,
          3.76,
          -2.1,
          0.75,
          0,
          phone ? 78 : 50,
          a,
          phone ? -0.12 : 0,
        ],
        [
          6.78,
          -5.46,
          3.45,
          0.54,
          -3.53,
          0.31,
          -0.24,
          phone ? 76 : 47,
          a,
          phone ? -0.12 : 0,
        ],
        [
          7,
          -3.89,
          2.52,
          -1.65,
          -3.76,
          0.26,
          -0.32,
          phone ? 74 : 47,
          phone ? 0 : 0.16,
          phone ? -0.115 : 0,
        ],
        [
          7.86,
          -3.78,
          2.44,
          -1.51,
          -3.76,
          0.26,
          -0.32,
          phone ? 71 : 45,
          phone ? 0 : 0.16,
          phone ? -0.118 : 0,
        ],
        [
          8.38,
          -3.74,
          2.32,
          -1.35,
          -3.76,
          0.26,
          -0.32,
          phone ? 73 : 46,
          phone ? 0 : 0.16,
          phone ? -0.116 : 0,
        ],
        [
          8.62,
          -5.43,
          2.95,
          0.23,
          -3.31,
          0.35,
          -0.13,
          phone ? 74 : 49,
          a,
          phone ? -0.135 : 0,
        ],
        [
          8.78,
          -4.4,
          2.76,
          2.27,
          -2.68,
          0.38,
          1.09,
          phone ? 73 : 52,
          a,
          phone ? -0.135 : 0,
        ],
        [
          9,
          -2.42,
          2.35,
          2.86,
          -2.52,
          0.17,
          1.22,
          phone ? 73 : 47,
          a,
          phone ? -0.13 : 0,
        ],
        [
          9.42,
          -2.52,
          1.97,
          2.46,
          -2.52,
          0.17,
          1.22,
          phone ? 68 : 45,
          a,
          phone ? -0.135 : 0,
        ],
        [
          10,
          -8.7,
          3.22,
          5,
          0,
          0.95,
          0.43,
          phone ? 93 : 50,
          phone ? 0.025 : a * 0.9,
          phone ? -0.124 : 0,
        ],
      ]);
      [cx, cy, cz, s] = track(p, [
        [2.2, -1.48, 0.0445, 1.44, 1],
        [2.92, -1.48, 0.0445, 1.44, 1],
        [3.37, -0.83, 0.27, 1.22, 0.91],
        [3.93, 0, 0.22, 1.12, 0.87],
        [4.1, 0.52, 0.49, 1.22, 0.82],
        [4.31, 1.64, 1.74, 1, 0.7],
        [4.42, 2.502, 1.74, -0.34, 0.68],
        [4.55, 2.502, 1.02, -0.34, 0.68],
        [4.65, 2.502, 0.638, -0.34, 0.68],
      ]);
      sale.update(p);
      shadow.position.x = cx;
      shadow.position.z = cz;
      shadow.material.opacity = Math.max(0, 1 - cy * 2.5);
    }
    product.visible = true;
    if (pay && self) {
      const pose = sale.update(p, phone, ratio);
      [x, y, z, tx, ty, tz, fov, offX, offY] = pose.shot;
      [cx, cy, cz, s] = pose.can;
      product.visible = till.visible && pose.visible;
      shadow.visible = false;
    }
    if (pay) settle(p - (self ? 9 : 5));
    product.position.set(cx, cy, cz);
    product.scale.setScalar(s);
    const tilt = pay ? (self ? 0 : split) : ease(p, 1.88, 2);
    product.rotation.set(
      0.035 * tilt,
      (pay ? 0 : -pi / 2) +
        2 * pi * ease(p, 1.86, 2) +
        (held ? 0 : yaw) * ease(p, 1.87, 1.94) * (1 - ease(p, 2.44, 2.81)),
      0,
    );
    product.rotateZ(tilt * 0.139);
    product.position.x += pay && !self ? 0.076 * split : 0;
    product.position.z += pay ? 0 : 0.0152 * ease(p, 1.88, 2);
    if (pay) serve(p, product);
    // Orbit the subject, with clearance for the doorway, shelving and monitor.
    const orbit = T.MathUtils.clamp(yaw, -1, 1);
    const [sweep, lift] = track(p, [
      [0, 0.51, 2.05],
      [0.31, 0.3, 1.04],
      [0.53, 0.134, 0.36],
      [0.83, 0.122, 0.35],
      [1, 0.164, 0.52],
      [1.34, 0.11, 0.42],
      [1.67, 0.16, 0.14],
      [1.84, 0.29, 0.12],
      [1.95, 0, 0.08],
      [2.4, 0, 0.19],
      [2.81, 0.47, 1.27],
      [3, 0.31, 1.31],
      [3.91, 0.24, 0.58],
      [4.34, 0.23, 0.65],
      [4.5, self ? 0.16 : 0.095, 0.23],
      [4.67, 0.28, 0.52],
      [4.8, 0, 0],
      [5.6, 0, 0],
      [6, 0.09, 0.22],
      [7, 0.29, 0.41],
      [8, 0.26, 0.54],
      [9, 0.2, 0.34],
      [10, 0.18, 0.63],
      [11, 0.26, 0.4],
      [12, 0.24, 0.4],
      [13, 0.16, 0.36],
      [14, 0.45, 0.92],
    ]);
    // Leave the hand a clear approach to the can even during a held diagonal drag.
    const reach = self
      ? ease(p, 8.71, 8.81) * (1 - ease(p, 8.85, 8.95)) +
        ease(p, 6.43, 6.78) * (1 - ease(p, 7.53, 7.8))
      : ease(p, 4.36, 4.48) * (1 - ease(p, 4.54, 4.67));
    const angle = -orbit * sweep * (1 - 0.62 * reach),
      dx = x - tx,
      dz = z - tz;
    x = tx + dx * Math.cos(angle) + dz * Math.sin(angle);
    z = tz + dz * Math.cos(angle) - dx * Math.sin(angle);
    if (p < 1.31) {
      // A held diagonal drag can swing the camera through a parked car,
      // then into the customer entering on the left. Keep the path reversible.
      const crossing = ease(z, 6.1, 7.8) * (1 - ease(z, 12.5, 16.2));
      const halfLane = lerp(15, 3.35, crossing);
      x = T.MathUtils.clamp(x, -halfLane, halfLane);
      const doorway = ease(p, 0.39, 0.53) * (1 - ease(p, 1.06, 1.31));
      const passing = ease(p, 0.59, 0.68) * (1 - ease(p, 0.91, 1.04));
      const left = lerp(-0.91, -0.2, passing);
      x = lerp(x, T.MathUtils.clamp(x, left, 0.91), doorway);
    }
    y = Math.max(pay ? 0.72 : 0.91, y + pitch * lift * (1 - 0.5 * reach));
    if (pay && !self) {
      if (p < 6.45 || p > 8.85) z = Math.max(z, 1.98);
      if (p > 3 && p < 4.85 && z > 2.58) {
        // Keep the dolly on the monitor side of the operator's elbow.
        x = Math.min(x, 1.12 - 0.95 * ease(p, 4.23, 4.46));
      }
    }
    if (self && pay && p > 7.33 && p < 8.79) {
      x = Math.max(0.92, x);
      z = Math.min(z, lerp(6, 1.51, ease(p, 7.63, 7.95)));
    }
    if (self && p > 8.86 && p < 12.9) {
      // Approach the screen along the free side of the customer's shoulder,
      // including when a previous orbit gesture is still held.
      const clearance = ease(z, 1.22, 1.62) * (1 - ease(z, 3.06, 3.88));
      x = lerp(x, Math.min(x, -0.14), clearance);
    }
    // Opening plates span 10:11 (portrait), 16:15 (tablet) or 32:9
    // (landscape). Match the CSS crop around the optical centre, including
    // the sky. Ease back to the normal sky UVs as we approach the doors.

    const opening = 1 - ease(p, 0, 0.31);
    let zoom = narrow
      ? Math.min(1.5, 1.6 / ratio)
      : lerp(1, Math.min(1, 32 / 9 / ratio), opening);
    if (phone && portraitFrame) {
      // The can briefly fills more of the frame as it leaves the shelf.
      // Ease the crop through both studio rigs without moving the grip.
      const weight = held
        ? ease(p, 3.63, 4) * (1 - ease(p, 4, 4.59)) +
          ease(p, 8.8, 9) * (1 - ease(p, 10.42, 10.55))
        : ease(p, 1.54, 1.7) * (1 - ease(p, 2.32, 2.53));
      const lift = ease(p, 1.76, 1.9) * (1 - ease(p, 1.9, 1.99));
      const scale = portraitFrame.scale * (1 - 0.13 * lift);
      zoom /= lerp(1, scale, weight);
      offY = lerp(offY, portraitFrame.center - 0.5 - 0.03 * lift, weight);
    }
    if (zoom !== 1)
      fov = (360 / pi) * Math.atan(Math.tan((fov * pi) / 360) * zoom);
    if (exterior.visible) {
      const span = phone ? 10 / 11 : narrow ? 1.6 : 16 / 9;
      const u = lerp(1, (ratio * zoom) / span, opening);
      const v = lerp(1, zoom / (narrow ? 1.5 : 1), opening);
      sky.repeat.set(u, v);
      sky.offset.set((0.5 + offX) * (1 - u), (0.5 - offY) * (1 - v));
    }
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
    // Separate millimetre-spaced signs at the back of the store in the
    // depth buffer. Restore the close range before the hand and can arrive.
    camera.near =
      0.015 +
      0.065 * (1 - ease(p, 1.12, 1.52)) +
      0.27 * (1 - ease(p, 0.31, 0.61));
    camera.fov = fov;
    camera.setViewOffset(
      width,
      height,
      -width * offX,
      -height * offY,
      width,
      height,
    );
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  // Prime shader variants and the shadow map while the matching storefront
  // poster is still visible. Start the animation clock only on a live frame.
  till.visible = false;
  await prepareGraphics(scene);
  draw(0, 0);
  await new Promise(requestAnimationFrame);
  return {
    prepareTill,
    draw,
    resize,
    reduceQuality() {
      if (motionDpr > 1) motionDpr = Math.max(1, motionDpr - 0.25);
    },
    setStill(still) {
      // Only the final, static frame pays for the full mobile resolution.
      const next = phone && still ? stillDpr : motionDpr;
      if (dpr === next) return;
      dpr = next;
      renderer.setDrawingBufferSize(width, height, dpr);
    },
    creditHit(x, y) {
      if (!sale) return false;
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2((x * 2) / width - 1, 1 - (y * 2) / height),
        camera,
      );
      const uv = ray.intersectObject(sale.display, false)[0]?.uv;
      return (
        uv &&
        (self
          ? uv.x > 0.051 && uv.x < 0.491 && uv.y > 0.396 && uv.y < 0.537
          : uv.x > 0.02 && uv.x < 0.225 && uv.y > 0.389 && uv.y < 0.501)
      );
    },
    hitsProduct: (x, y) => {
      const pointer = new T.Vector2((2 * x) / width - 1, 1 - (2 * y) / height);
      const ray = new T.Raycaster();
      ray.setFromCamera(pointer, camera);
      return ray.intersectObject(product, true).length > 0;
    },
    stats: () => ({
      dpr,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
  };
}
