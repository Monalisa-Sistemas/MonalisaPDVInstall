import * as T from "three";
export const pi = Math.PI,
  dark = 0x082e2b,
  teal = 0x006657,
  wood = 0xad6637,
  gold = 0xffaa50,
  milk = 0xf9eacf,
  steel = 0x98a8a1;
let seed = 427;
export function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export function add(parent, obj, x = 0, y = 0, z = 0, s = 1, angle = 0) {
  obj.position.set(x, y, z);
  obj.scale.setScalar(s);
  obj.rotation.y = angle;
  parent.add(obj);
  return obj;
}
export function texture(w, h, fn) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  fn(c.getContext("2d", { willReadFrequently: true }), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const plane = new T.PlaneGeometry();
export function decal(parent, map, w, h, x, y, z, angle = 0, params = {}) {
  const m = add(
    parent,
    new T.Mesh(
      plane,
      new T.MeshBasicMaterial({ map, toneMapped: false, ...params }),
    ),
    x,
    y,
    z,
    1,
    angle,
  );
  m.scale.set(w, h, 1);
  return m;
}
export function sign(
  parent,
  txt,
  w,
  h,
  x,
  y,
  z,
  bg = "#053b35",
  fg = "#fff4dc",
  angle = 0,
) {
  // The narrow aisle end caps are only seen from the central aisle.
  // Keep the price tag and overhead signs at full close-up resolution.
  const width = w === 0.55 ? 512 : 1024;
  const map = texture(width, Math.round((width * h) / w), (c, a, b) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, a, b);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    let size = b * 0.6;
    c.font = "bold " + size + "px Arial";
    size *= Math.min(1, (0.9 * a) / c.measureText(txt).width);
    c.font = "bold " + size + "px Arial";
    c.fillText(txt, a * 0.5, b * 0.535);
  });
  return decal(parent, map, w, h, x, y, z, angle);
}
const ao = texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#081a16cf");
  g.addColorStop(0.6, "#09211862");
  g.addColorStop(1, "#09211800");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export function shade(parent, x, z, w, d, y = 0.012) {
  const m = decal(parent, ao, w, d, x, y, z, 0, {
    transparent: true,
    depthWrite: false,
  });
  m.rotation.x = -pi / 2;
  return m;
}
const box = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(0.5, 0.5, 1, 8),
  ball = new T.SphereGeometry(0.5, 7, 4),
  leaf = new T.IcosahedronGeometry(0.5),
  can = new T.CylinderGeometry(0.5, 0.5, 1, 8),
  mat = new T.MeshStandardMaterial({ roughness: 0.72 }),
  lit = new T.MeshBasicMaterial({ toneMapped: false }),
  glass = new T.MeshStandardMaterial({
    color: 0x83cfdb,
    transparent: true,
    opacity: 0.18,
    roughness: 0.19,
    metalness: 0.6,
    depthWrite: false,
  });
const types = { box, rod, ball, leaf, can, light: box, glass: box, bulb: rod };
export function batch(parent) {
  const sets = {},
    temp = new T.Object3D();
  function put(type, c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(rx, ry, rz);
    temp.updateMatrix();
    (sets[type] ??= []).push([temp.matrix.clone(), new T.Color(c)]);
  }
  const b = (...args) => put("box", ...args),
    r = (...args) => put("rod", ...args),
    o = (...args) => put("ball", ...args);
  function done(shadows = true) {
    for (const [type, list] of Object.entries(sets)) {
      const m = new T.InstancedMesh(
        types[type],
        type === "glass" ? glass : ["light", "bulb"].includes(type) ? lit : mat,
        list.length,
      );
      list.forEach(([a, c], i) => {
        m.setMatrixAt(i, a);
        m.setColorAt(i, c);
      });
      m.castShadow = shadows && m.material === mat;
      m.receiveShadow = true;
      parent.add(m);
    }
  }
  return { put, b, r, o, done };
}
export function ground(parent, w, d, z, outside) {
  const map = texture(512, 512, (c, a, b) => {
    c.fillStyle = outside ? "#b5aaa0" : "#c6bda9";
    c.fillRect(0, 0, a, b);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const l = outside ? 70 + rnd() * 8 : 85 + rnd() * 5;
        c.fillStyle = "hsl(37,22%," + l + "%)";
        c.fillRect(i * 128 + 1, j * 128 + 1, 126.7, 126.7);
      }
    for (let i = 0; i < 35000; i++) {
      c.fillStyle = rnd() < 0.5 ? "#54422413" : "#ffffff20";
      c.fillRect(rnd() * 512, rnd() * 512, 1.7, 1.7);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(w / 3, d / 3);
  const m = add(
    parent,
    new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshStandardMaterial({
        map,
        metalness: 0.075,
        roughness: outside ? 0.84 : 0.47,
      }),
    ),
    0,
    0,
    z,
  );
  m.rotation.x = -pi / 2;
  m.receiveShadow = true;
  // Reflect the positions of the ceiling strips analytically on the polished floor.
  // A full planar mirror would double the cost of every frame in the store.
  if (!outside)
    m.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec3 viewDir=normalize(vViewPosition);
      vec3 wp=cameraPosition-inverseTransformDirection(viewDir,viewMatrix)*length(vViewPosition);
      vec3 r=reflect(normalize(wp-cameraPosition),vec3(0.,1.,0.));
      vec2 light=wp.xz+3.8*r.xz/max(.025,r.y);
      vec2 cell=abs(fract(light/3.+.5)-.5)*3.;
      float stripe=(1.-smoothstep(.04,.33,cell.x))*(1.-smoothstep(1.,1.52,cell.y));
      float window=smoothstep(-6.,.5,wp.z);
      float pool=1.-smoothstep(.0,1.6,abs(wp.x));
      outgoingLight*=.68+pool*.24;
      outgoingLight+=vec3(1.,.9,.65)*window*.22;
      outgoingLight+=vec3(.92,1.,.98)*stripe*smoothstep(-18.,-14.,light.y)*(.065+pow(1.-r.y,3.)*.27);
      #include <opaque_fragment>`,
      );
    };
}
