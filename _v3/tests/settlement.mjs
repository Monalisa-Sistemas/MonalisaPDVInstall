// Component regression on a local Vite server, isolated from story timing.
// Run with node tests/settlement.mjs. Production journeys use tests/check.mjs.
import { chromium } from "@playwright/test";
import { config, inspect } from "./baseline.mjs";
import assert from "node:assert/strict";

const origin = new URL(process.env.URL || "http://127.0.0.1:3220/").origin;
const browser = await chromium.launch(config);
try {
  const page = await browser.newPage();
  const errors = await inspect(page, origin);
  await page.route("**/settlement-test", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<style>@font-face{font-family:Manrope;src:url(/Manrope-Variable.ttf);font-weight:100 900}</style>",
    }),
  );
  await page.goto(origin + "/settlement-test");
  await page.evaluate(async () => {
    await document.fonts.load("800 44px Manrope");
    const { selfSale, selfTotals } = await import("/src/self-sale.js");
    const { settlement } = await import("/src/settlement.js");
    const { Group } = await import("/node_modules/.vite/deps/three.js");
    const check = (ok, label) => {
      if (!ok) throw Error(label);
    };
    // Only the tenth item is scanned in the self sequence. Scrubbing
    // backwards must never cause a second beep.
    const { cues } = await import("/src/sound.js");
    let beeps = 0;
    const testAudio = {
      sampleRate: 48000,
      createBuffer: () => ({ copyToChannel() {} }),
      createBufferSource: () => ({
        connect() {},
        start() {
          beeps++;
        },
      }),
    };
    cues(testAudio, true, 2.5, 7.94);
    check(beeps === 0, "Bip antes do Monstruoso");
    cues(testAudio, true, 7.94, 7.95);
    cues(testAudio, true, 7.95, 3);
    check(beeps === 1, "Bip do décimo produto");
    const screen = await selfSale();
    const states = [
      "welcome",
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      "payment",
      "credit",
      "approved",
    ];
    const t = screen("welcome");
    const signatures = new Map();
    for (const state of states) {
      const tex = screen(state);
      const version = tex.version;
      check(
        t === tex && tex.colorSpace === "srgb" && tex.flipY,
        "Contrato da textura",
      );
      check(
        tex.image.width === 768 && tex.image.height === 1366,
        "Resolução do self",
      );
      signatures.set(state, tex.image.toDataURL());
      check(
        screen(state).version === version,
        "Reenvio desnecessário de textura",
      );
    }
    check(
      new Set(signatures.values()).size === states.length,
      "Etapas duplicadas no self",
    );
    for (const state of states.reverse())
      check(
        signatures.get(state) === screen(state).image.toDataURL(),
        "Volta no self " + state,
      );
    const values = [
      0,
      2490,
      2 * 849,
      2 * 499,
      789 - 50,
      479,
      Math.round(0.742 * 699),
      Math.round(0.486 * 899),
      2 * 349,
      1090 - 100 + 70,
      899 - 300,
    ];
    let running = 0;
    values.forEach((value, index) => {
      running += value;
      check(running === selfTotals[index], "Total incorreto na linha " + index);
    });
    check(selfTotals[9] === 9118, "Total antes da lata");
    check(running === 9717, "Total final do self");
    for (const self of [false, true]) {
      const till = new Group(),
        pad = new Group();
      const frames = new Map();
      let current;
      const update = await settlement(
        till,
        self,
        self ? screen : null,
        pad,
        (texture) => (current = texture),
      );
      const [lcd, card] = pad.children;
      const [slip] = till.children;
      check(
        card.getObjectByName("Cliente · pagamento").scale.x > 0,
        "Pegada com a mão direita",
      );
      const positions = [
        0.54, 0.55, 1.3, 1.31, 1.94, 2.4, 2.65, 2.66, 3.24, 3.35, 3.36, 3.55,
        3.93, 4.32, 5,
      ];
      function sample(p) {
        current = null;
        update(p);
        check(!!current === p >= 0.55, "Tela fora de fase " + p);
        check(lcd.visible === p >= 1.95, "Pinpad fora de fase " + p);
        if (card.visible)
          check(card.position.x > 0, "Aproximação pela direita");
        check(card.visible === (p > 2 && p < 3.2), "Cartão fora de fase " + p);
        check(slip.visible === p > 3.55, "Cupom fora de fase " + p);
        return {
          register: current?.image.toDataURL(),
          terminal: lcd.visible && lcd.material.map.image.toDataURL(),
          card: card.visible && card.position.toArray().join(),
          paper: slip.visible ? slip.geometry.attributes.uv.getY(0) : 0,
        };
      }
      for (const p of positions) frames.set(p, sample(p));
      const at = (p) => frames.get(p);
      check(
        at(0.55).register === at(1.3).register &&
          at(1.3).register !== at(1.31).register,
        "Seleção de crédito",
      );
      check(at(2.65).terminal !== at(2.66).terminal, "Processamento ausente");
      check(
        at(3.35).terminal !== at(3.36).terminal &&
          at(3.35).register !== at(3.36).register,
        "Aprovação ausente",
      );
      check(
        at(3.93).paper > 0 && at(3.93).paper < 1 && at(4.32).paper === 1,
        "Impressão sem transição",
      );
      for (const p of positions.reverse()) {
        const sampleBack = sample(p);
        for (const key of Object.keys(sampleBack))
          check(at(p)[key] === sampleBack[key], "Retorno " + key + " em " + p);
      }
    }
  });
  assert.deepEqual(errors, []);
  console.log(
    "OK · 15 telas, totais, crédito, processamento, aprovação e impressão nos dois sentidos",
  );
} finally {
  await browser.close();
}
