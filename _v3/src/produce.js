import { texture } from "./parts.js";

// One compact print atlas for the entire display. Blender's custom UVs survive
// Meshopt compression, and all the non-printed surfaces sample plain white.
function priceTags() {
  const rows = [
    ["Pera", "8,90"],
    ["Laranja", "4,50"],
    ["Tomate", "7,90"],
    ["Abacate", "5,90"],
    ["Melancia", "3,80"],
  ];
  const map = texture(512, 1024, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 512, 1024);
    rows.forEach(([name, price], i) => {
      c.save();
      c.translate(0, i * 128);
      c.fillStyle = "#ffcc57";
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#143e32";
      c.fillRect(0, 0, 244, 128);
      c.fillStyle = "#fff7e2";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 46px Arial";
      c.fillText(name, 122, 67, 223);
      c.fillStyle = "#173e31";
      c.font = "bold 26px Arial";
      c.fillText("R$", 275, 49);
      c.font = "bold 69px Arial";
      c.fillText(price, 376, 66);
      c.font = "bold 22px Arial";
      c.fillText("kg", 472, 78);
      c.restore();
    });
    c.fillStyle = "#064737";
    c.fillRect(0, 640, 512, 128);
    c.save();
    c.translate(256, 705);
    c.scale(0.68, 1);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff2ce";
    c.font = "bold 78px Arial";
    c.fillText("HORTIFRÚTI", 0, 0);
    c.fillStyle = "#f2b747";
    for (const side of [-1, 1]) c.fillRect(side * 292 - 40, -3, 80, 6);
    c.restore();
  });
  map.flipY = false;
  return map;
}
export function produce(parent, gltfScene) {
  const mesh = gltfScene.getObjectByName("Produce");
  mesh.geometry.setAttribute("uv", mesh.geometry.getAttribute("_sticker"));
  mesh.material.map = priceTags();
  mesh.material.needsUpdate = true;
  mesh.receiveShadow = true;
  gltfScene.position.set(0, 0, -13.33);
  parent.add(gltfScene);
}
