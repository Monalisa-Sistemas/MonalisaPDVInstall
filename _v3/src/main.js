import {
  money,
  canPrice,
  canDiscount,
  selfDiscount,
  selfTotal,
  selfFee,
  selfTotals,
} from "./pricing.js";
import { makePace, readingTime } from "./pace.js";
import { cues, ambience } from "./sound.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { stage } from "./stage.js";
gsap.registerPlugin(ScrollTrigger);
const $ = (id) => document.getElementById(id),
  param = new URLSearchParams(location.search),
  reduce = matchMedia("(prefers-reduced-motion:reduce)"),
  self = param.has("self") || location.hash === "#self",
  steps = [
    [
      "A loja desperta",
      "Toda grande<br>história começa<br>com <em>uma venda.</em>",
      "Da escolha na prateleira ao cupom, veja a rapidez de uma venda no Monalisa PDV.",
      "Entrar na loja",
    ],
    [
      "Por dentro do mercado",
      "Cada segundo<br><em>conta.</em>",
      "Entre pelos corredores e acompanhe o caminho de uma compra até o caixa.",
      "Escolher um produto",
    ],
    [
      "Monstruoso  ·  473 ml",
      "Uma escolha.<br><em>Uma venda.</em>",
      "Arraste para girar a lata e descobrir o código de barras.",
      "Levar ao caixa",
    ],
    ...(self
      ? [
          [
            "Self-checkout",
            "Sua compra.<br><em>No seu ritmo.</em>",
            "A cliente já registrou nove produtos. Com o Monstruoso na mão, ela confere a compra antes da última leitura.",
            "Ver a compra",
          ],
          [
            "Resumo parcial",
            `Nove produtos.<br><em>R$ ${money(selfTotals[9])}.</em>`,
            "A tela mostra os itens da compra, as quantidades e os descontos já aplicados.",
            "Ver as sacolas",
          ],
          [
            "Área de apoio",
            "Tudo no<br><em>seu lugar.</em>",
            "As compras já estão nas duas sacolas. Na segunda, sobrou espaço para a lata.",
            "Ver o último produto",
          ],
          [
            "Monstruoso · 473 ml",
            "O último<br><em>produto.</em>",
            "A cliente segura o Monstruoso junto ao leitor. O código de barras identifica a bebida.",
            "Ver o leitor",
          ],
          [
            "Leitor integrado",
            "Pronto para<br><em>a leitura.</em>",
            "Aproxime a lata do leitor ou continue rolando para acompanhar a compra.",
            "Passar a lata",
          ],
          [
            "Leitura · 10º produto",
            "Ela mesma<br><em>passa a lata.</em>",
            `O leitor identifica o Monstruoso. Com a promoção de R$ ${money(canDiscount)}, ele entra por R$ ${money(canPrice - canDiscount)}.`,
            "Guardar a lata",
          ],
          [
            "Resumo da compra",
            "Tudo certo<br><em>na tela.</em>",
            `Dez produtos, R$ ${money(selfDiscount)} em descontos e R$ ${money(selfFee)} de acréscimo. Total de R$ ${money(selfTotal)}.`,
            "Ir ao pagamento",
          ],
        ]
      : [
          [
            "PDV tradicional",
            "Tudo pronto<br><em>no caixa.</em>",
            "Cinco produtos, R$ 49,95. O desconto no feijão e o acréscimo no leite já estão na tela.",
            "Passar a lata",
          ],
          [
            "Leitura  ·  6º produto",
            "Bip. Entrou<br><em>na venda.</em>",
            "O Monstruoso entra por R$ 5,99. A promoção de R$ 3,00 já aparece na tela.",
            "Guardar a lata",
          ],
          [
            "Monalisa PDV",
            "A venda no Monalisa PDV",
            "Seis produtos. Com os ajustes, o total fica em R$ 55,94.",
            "Ir ao pagamento",
          ],
        ]),
    [
      "Pagamento",
      "Como quer<br><em>pagar?</em>",
      self
        ? "Toque em Crédito ou role para acompanhar a escolha da cliente."
        : "Selecione Crédito TEF ou role para acompanhar a escolha no caixa.",
      "Selecionar crédito",
    ],
    [
      "Crédito · " + (self ? `R$ ${money(selfTotal)}` : "R$ 55,94"),
      "É só<br><em>aproximar.</em>",
      "Com o crédito selecionado, a cliente aproxima o cartão da maquininha.",
      "Aproximar o cartão",
    ],
    [
      "Autorização",
      "Só mais<br><em>um instante.</em>",
      "A maquininha processa o pagamento antes de liberar o comprovante.",
      "Ver confirmação",
    ],
    [
      "Pagamento aprovado",
      "O cupom<br><em>está saindo.</em>",
      "Produtos, ajustes e o total de " +
        (self ? `R$ ${money(selfTotal)}` : "R$ 55,94") +
        " ficam no mesmo comprovante demonstrativo.",
      "Concluir a compra",
    ],
    [
      "Compra concluída",
      "Tudo pronto<br><em>para levar.</em>",
      self
        ? "Duas sacolas prontas e o cupom impresso. Veja também o atendimento no caixa tradicional."
        : "Da gôndola à sacola, o Monstruoso passou pelo caixa. Agora acompanhe a cliente no autoatendimento.",
      self ? "Ver PDV tradicional" : "Ver self-checkout",
    ],
  ];
const end = steps.length - 1,
  cart = end - 5,
  read = self ? 7.945 : 3.93;
// The camera and the offline posters keep their original keyframes.
// A narrative stop can share that frame while using a more precise cue.
function chapter(at, from, scene, copy = steps[scene]) {
  return { at, from, scene, copy };
}
const bag = [
  "Empacotamento",
  "Direto para<br><em>a sacola.</em>",
  self
    ? "A cliente guarda o Monstruoso na segunda sacola. Os dez produtos já estão na tela."
    : "O operador guarda a lata com os outros cinco produtos. A cliente confere o total antes de pagar.",
  "Conferir a compra",
];
const chapters = [
  chapter(0, 0, 0),
  ...(self
    ? []
    : [
        chapter(0.63, 0.43, 1, [
          "Entrada",
          "Portas<br><em>abertas.</em>",
          "As portas se abrem e os primeiros clientes entram no mercado.",
          "Ver os corredores",
        ]),
      ]),
  chapter(1, self ? 0.55 : 0.83, 1),
  ...(self
    ? []
    : [
        chapter(1.65, 1.46, 2, [
          "Na prateleira",
          "A última<br><em>escolha.</em>",
          "A cliente pega uma lata de Monstruoso. No caixa, ela vai encontrar o mesmo preço da prateleira.",
          "Ver a lata",
        ]),
      ]),
  chapter(2, self ? 1.54 : 1.88, 2),
  ...(self
    ? [
        chapter(3, 2.53, 3),
        chapter(4, 3.63, 4),
        chapter(5, 4.59, 5),
        chapter(6, 5.5, 6),
        chapter(7, 6.78, 7),
        chapter(8, read, 8),
        chapter(8.72, 8.29, 8, bag),
        chapter(9, 8.8, 9),
      ]
    : [
        chapter(2.68, 2.53, 3, [
          "Na esteira",
          "Agora é com<br><em>o operador.</em>",
          "O Monstruoso chega à esteira. A cliente aguarda enquanto o operador prepara a leitura.",
          "Ver o caixa",
        ]),
        chapter(3, 2.86, 3),
        chapter(4, read, 4),
        chapter(4.65, 4.3, 4, bag),
        chapter(5, 4.77, 5),
      ]),
  chapter(cart + 1, cart + 0.55, cart + 1),
  ...(self
    ? []
    : [
        chapter(6.39, 6.31, 6, [
          "Crédito TEF",
          "Crédito<br><em>selecionado.</em>",
          "A cliente vai pagar R$ 55,94. O operador encaminha o valor para a maquininha.",
          "Ver a maquininha",
        ]),
      ]),
  chapter(cart + 2, cart + 1.55, cart + 2),
  chapter(cart + 3, cart + 2.66, cart + 3),
  chapter(cart + 4, cart + 3.55, cart + 4),
  chapter(end, end - 0.45, end),
];
const lastChapter = chapters.length - 1;
const advance = makePace(chapters, end);
const number = (i) => String(i + 1).padStart(2, "0");
document.body.dataset.route = self ? "self" : "pdv";
document
  .querySelector('#modes [data-route="' + document.body.dataset.route + '"]')
  .setAttribute("aria-current", "page");
$("pay").onclick = () => goto(cart + 1);
let p = 0,
  target = 0,
  yaw = 0,
  pitch = 0,
  index = -1,
  view,
  frame = 0,
  last = 0,
  manual = false,
  muted = true,
  sound,
  slow = 0,
  ready = false;
const clamp = gsap.utils.clamp(0, end);
const max = () => document.documentElement.scrollHeight - innerHeight;
let playing = false,
  readingTimer;
function updateHint() {
  $("hint").textContent = playing
    ? "Role para pausar"
    : index === lastChapter
      ? "Rever a história"
      : "Role para explorar";
}
function setPlaying(value) {
  playing = value;
  clearTimeout(readingTimer);
  readingTimer = undefined;
  const button = $("autoplay");
  button.setAttribute("aria-pressed", String(value));
  button.title = value
    ? "Pausar história"
    : "Reproduzir história automaticamente";
  updateHint();
}
function seek(n) {
  target = clamp(n);
  window.scrollTo(0, (max() * target) / end);
  request();
}
function goto(n) {
  if (playing) setPlaying(false);
  seek(n);
}
function pause() {
  // Anchor the next gesture at the frame on screen, not a future stop.
  if (playing) goto(p);
}
$("autoplay").onclick = () => {
  if (playing) return pause();
  if (p === end) {
    p = advance(p, 0, 0, true);
    yaw = pitch = 0;
  }
  setPlaying(true);
  // A gesture may have left us halfway between two camera stops.
  const stop = chapters.find(({ at }) => at >= p - 0.001);
  seek(stop.at);
};
function readChapter() {
  if (index === lastChapter) return setPlaying(false);
  if (readingTimer !== undefined) return;
  const next = nextChapter();
  const caption =
    !self && chapters[index].scene === cart
      ? $("summary").innerText
      : $("desc").textContent;
  readingTimer = setTimeout(() => {
    readingTimer = undefined;
    seek(next);
  }, readingTime(caption));
}
// A new gesture can arrive after ScrollTrigger has read the native scroll offset.
function reverse(delta) {
  if (Math.abs(target - p) > 0.025 && delta * (target - p) < 0) goto(p + delta);
}
addEventListener(
  "wheel",
  (e) => {
    const pixels = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    if (!e.ctrlKey && e.deltaY) {
      pause();
      reverse((e.deltaY * pixels * end) / max());
    }
  },
  { passive: true },
);
let finger;
addEventListener("touchstart", (e) => (finger = e.touches[0].clientY), {
  passive: true,
});
addEventListener(
  "touchmove",
  (e) => {
    const y = e.touches[0].clientY;
    if (e.touches.length === 1) {
      pause();
      reverse(((finger - y) * end) / max());
    }
    finger = y;
  },
  { passive: true },
);
ScrollTrigger.create({
  start: 0,
  end: () => max(),
  invalidateOnRefresh: true,
  onUpdate: () => {
    // Native scroll positions can round a fractional camera stop to a pixel.
    if (manual || Math.abs(scrollY - (max() * target) / end) < 1) return;
    if (playing) setPlaying(false);
    target = clamp((scrollY * end) / max());
    request();
  },
});
$("sound").onclick = () => {
  sound ??= new AudioContext();
  sound.resume();
  muted = !muted;
  $("sound").setAttribute("aria-pressed", String(!muted));
  ambience(sound, p, !muted && !document.hidden);
};
const links = chapters.map(({ at, copy: [title] }, i) => {
  const btn = document.createElement("button");
  btn.textContent = number(i) + "　" + title;
  btn.onclick = () => {
    $("menu").close();
    goto(at);
  };
  document.querySelector("#menu nav").append(btn);
  const jump = document.createElement("button");
  jump.setAttribute("aria-label", btn.textContent);
  jump.title = btn.textContent;
  jump.onclick = () => goto(at);
  $("progress").append(jump);
  return { btn, jump };
});
const touchRail = matchMedia("(pointer:coarse), (max-width:900px)");
function adaptRail() {
  $("progress").inert = touchRail.matches;
}
touchRail.addEventListener("change", adaptRail);
adaptRail();
function openMenu() {
  pause();
  $("menu").showModal();
  const active = links[index]?.btn;
  active?.focus({ preventScroll: true });
  active?.scrollIntoView({ block: "center" });
}
$("chapters").onclick = $("counter").onclick = openMenu;
$("download").addEventListener("click", pause);
if (import.meta.env.MODE !== "pages") {
  $("download").onclick = (event) => {
    event.preventDefault();
    $("installer").showModal();
  };
}
$("home").onclick = () => goto(0);
const previousChapter = () => chapters[Math.max(index - 1, 0)].at;
const nextChapter = () => chapters[Math.min(index + 1, lastChapter)].at;
$("prev").onclick = () => goto(previousChapter());
$("next").onclick = () => goto(index === lastChapter ? 0 : nextChapter());
$("action").onclick = () =>
  index === lastChapter
    ? document.querySelector("#modes a:not([aria-current])").click()
    : goto(nextChapter());
document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  // Native scrolling must start from the visible frame, just like a wheel.
  // Keep Space on buttons available for activation, including play/pause.
  if (
    e.key === "Escape" ||
    e.key === "ArrowUp" ||
    e.key === "ArrowDown" ||
    (e.key === " " && !e.target.closest("button"))
  )
    pause();
  const dest = {
    ArrowRight: nextChapter(),
    ArrowLeft: previousChapter(),
    PageDown: nextChapter(),
    PageUp: previousChapter(),
    End: end,
    Home: 0,
  }[e.key];
  if (dest !== undefined) {
    e.preventDefault();
    goto(dest);
  }
});
let drag;
$("scene").ondblclick = () => {
  yaw = pitch = 0;
  request();
};
$("scene").onpointerdown = (e) => {
  pause();
  drag = {
    x: e.clientX,
    y: e.clientY,
    yaw,
    pitch,
    start: p,
    scan: p > read - 1.2 && p < read && view?.hitsProduct(e.clientX, e.clientY),
  };
  $("scene").setPointerCapture(e.pointerId);
};
$("scene").onpointermove = (e) => {
  if (!drag) return;
  const change = (e.clientX - drag.x) / innerWidth;
  if (drag.scan && change > 0.025) {
    goto(Math.min(Math.ceil(read), drag.start + change * 3.4));
  } else {
    const rotateCan = drag.start > 1.87 && drag.start < 2.62;
    yaw = rotateCan
      ? drag.yaw + change * 10
      : gsap.utils.clamp(-1, 1, drag.yaw + change * 2.37);
    if (e.pointerType !== "touch")
      pitch = gsap.utils.clamp(
        -0.73,
        1,
        drag.pitch + ((e.clientY - drag.y) / innerHeight) * 1.92,
      );
  }
  request();
};
$("scene").onpointerup = (e) => {
  if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) {
    if (
      p > cart + 0.54 &&
      p < cart + 1.95 &&
      view?.creditHit(e.clientX, e.clientY)
    )
      goto(cart + 2);
    else if (!self && p > 4.6 && p < 5.51) $("detail").showModal();
    else if (p > read - 1.2 && p < read) goto(Math.ceil(read));
    else if (self && p > 3.53 && p < 4.4) goto(5);
    else if (p > cart + 1.95 && p < cart + 2.69) goto(cart + 3);
  }
  drag = null;
  request();
};
$("scene").onpointercancel = () => {
  drag = null;
  request();
};
$("expand").onclick = () => {
  pause();
  $("detail").showModal();
};
let lastReveal, lastLive, portraitFrame;
// Measure only when a close-up changes or the viewport is resized. Both
// the studio can and the totem fill about 48% of the reference frame.
function frameCloseup(stillCan) {
  const top = $("modes").getBoundingClientRect().bottom;
  const bottom = document.querySelector("section").getBoundingClientRect().top;
  const height = $("scene").clientHeight;
  const center = (top + bottom) / (2 * height);
  const scale = gsap.utils.clamp(0.3, 1, (bottom - top - 36) / (0.48 * height));
  if (stillCan) {
    // In m2.webp the centre of the can sits 32.8% down the image.
    $("poster").style.setProperty("--can-height", scale * height + "px");
    $("poster").style.setProperty(
      "--can-top",
      (center - 0.328 * scale) * height + "px",
    );
  }
  return { center, scale };
}
function paint(now, poster = false) {
  const reveal = self
    ? 0
    : gsap.utils.clamp(0, 1, Math.min((p - 4.72) / 0.26, (5.49 - p) / 0.28));
  if (lastReveal !== reveal) {
    lastReveal = reveal;
    $("software").style.opacity = reveal;
    $("software").hidden = reveal <= 0;
    $("software").style.setProperty("--zoom", 0.93 + reveal * 0.07);
    $("expand").tabIndex = reveal > 0.8 ? 0 : -1;

    $("pay").tabIndex = reveal > 0.7 ? 0 : -1;
  }
  const active = chapters.findLastIndex(({ from }) => p >= from);
  // Users can navigate via the local stills even if a model is slow.
  // Hand over at the current position, never rewind to meet the loader.
  const live = !!view && (tillReady || p < 2.2);
  const changed = index !== active;
  if (changed || live !== lastLive) {
    lastLive = live;
    document.body.dataset.motion = String(live);
    if (!live) $("scene").style.opacity = "";
    else $("poster").style.backgroundImage = "none";
    index = active;
    const {
      scene: i,
      copy: [k, h, d, a],
    } = chapters[index];
    $("counter").textContent = number(index) + " / " + chapters.length;
    $("counter").setAttribute(
      "aria-label",
      "Capítulo " +
        (index + 1) +
        " de " +
        chapters.length +
        ". Abrir capítulos",
    );
    links.forEach(({ btn, jump }, j) => {
      btn.setAttribute("aria-current", String(j === index));
      jump.setAttribute("aria-current", String(j === index));
      jump.classList.toggle("visited", j < index);
    });
    $("label").textContent = k;
    document.querySelector("h1").innerHTML = h;
    $("desc").textContent = d;
    $("action").textContent = a;
    $("next").style.transform = i === end ? "rotate(180deg)" : "";
    $("next").setAttribute("aria-label", i === end ? "Rever" : "Avançar");
    document.body.dataset.step = i;
    updateHint();
    if (!live && chapters[index].at === 2)
      $("desc").textContent =
        "Acompanhe o Monstruoso da prateleira até o caixa.";
    const closeup = i === 2 || (self && [4, 9, 10].includes(i));
    portraitFrame =
      closeup && matchMedia("(max-aspect-ratio: 10/11)").matches
        ? frameCloseup(!live && i === 2)
        : null;
    if (!live)
      $("poster").style.backgroundImage =
        i === 0
          ? ""
          : "url(./" +
            (self && i >= 3 ? "s-" : "") +
            (innerWidth / innerHeight <= 10 / 11 ? "m" : "d") +
            i +
            ".webp)";
    if (changed && ready && !reduce.matches && !manual)
      gsap.fromTo(
        "section > *",
        { y: 7 },
        {
          y: 0,
          duration: 0.28,
          force3D: false,
          clearProps: "transform",
          overwrite: true,
        },
      );
  }
  if (live) {
    view.setStill(p === target && !drag && p >= 1.43);
    view.draw(
      p,
      reduce.matches ? 0 : now / 1000,
      yaw,
      pitch,
      poster ? null : portraitFrame,
    );
  }
}
let breeze,
  startedAt,
  tillReady = false;
function request() {
  if (!frame && ready && !document.hidden && !manual)
    frame = requestAnimationFrame(tick);
}
function tick(now) {
  frame = 0;
  const dt = Math.min(0.08, (now - last) * 0.001 || 0.016);
  last = now;
  const before = p,
    diff = target - p;
  p = advance(p, target, dt, reduce.matches);
  if (p !== before && !drag) {
    const damp = Math.exp(-dt * 8);
    yaw *= damp;
    pitch *= damp;
  }
  if (!muted && sound && !reduce.matches) cues(sound, self, before, p);
  ambience(sound, p, !muted && !document.hidden);
  // Idle cadence and isolated slow frames are not evidence of sustained load.
  if (Math.abs(diff) <= 0.15 || !view) slow = 0;
  else slow = dt > 0.032 ? slow + 1 : Math.max(0, slow - 1);
  if (slow >= 18) {
    slow = 0;
    view.reduceQuality();
  }
  startedAt ??= now;
  paint(now - startedAt);
  if (playing && p === target) readChapter();
  if (p !== target) request();
  else if (
    (p < 0.89 || (p < 1.43 && now - startedAt < 9000)) &&
    view &&
    !reduce.matches &&
    !manual &&
    !document.hidden
  ) {
    clearTimeout(breeze);
    breeze = setTimeout(request, p < 0.85 ? 30 : 50);
  }
}
addEventListener("resize", () => {
  view?.resize();
  if (playing) seek(target);
  index = -1;
  request();
});
document.addEventListener("visibilitychange", () => {
  ambience(sound, p, !muted && !document.hidden);
  if (document.hidden) {
    pause();
    clearTimeout(breeze);
    cancelAnimationFrame(frame);
    frame = 0;
  } else {
    last = performance.now();
    request();
  }
});
async function start() {
  paint(0);
  ready = true;
  // The compositor can animate the opening text while WebGL starts.
  if (!reduce.matches && !param.has("review"))
    document.querySelector("section").animate(
      [
        { transform: "translateY(10px)", opacity: 0.82 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 650, easing: "ease-out" },
    );
  try {
    if (!param.has("fallback")) view = await stage($("scene"), self);
  } catch (e) {
    console.warn("Prévia por imagens", e);
  }
  document.body.dataset.ready = "true";
  cancelAnimationFrame(frame);
  frame = 0;
  last = performance.now();
  if (view) {
    tick(last);
    try {
      await new Promise(requestAnimationFrame);
      await view.prepareTill();
      tillReady = true;
      if (!lastLive) paint(0);
    } catch (e) {
      console.warn("Prévia por imagens", e);
      view = undefined;
      document.body.dataset.motion = "false";
      index = -1;
      paint(0);
    }
  }
  request();
  if (param.has("review"))
    window.review = {
      jump(n, seconds = 0, { poster = false } = {}) {
        if (playing) setPlaying(false);
        manual = true;
        clearTimeout(breeze);
        cancelAnimationFrame(frame);
        frame = 0;
        target = p = advance(p, clamp(n), 0, true);
        yaw = pitch = 0;
        gsap.killTweensOf("section > *");
        gsap.set("section > *", { opacity: 1, y: 0 });
        paint(seconds * 1000, poster);
        window.scrollTo(0, (max() * p) / end);
        ScrollTrigger.update();
        manual = false;
      },
      stats: () => ({ p, ...view?.stats() }),
    };
}
start();
