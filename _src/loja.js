import { advance } from "./pace.js";
import { paymentScreen, cartCount, totals } from "./payment-screen.js";
import { currency } from "./receipt.js";
import { selfStory } from "./self-story.js";
import { sale } from "./receipt.js";
const $ = (s) => document.querySelector(s);
// Store camera, counter camera, headline and narrative at each scroll stop.
const story = [
  [
    0,
    null,
    "Abertura",
    "Sua loja.|Em movimento.",
    "Uma lata sai da prateleira. Acompanhe o caminho dela pelo caixa e veja o que acontece depois da venda.",
    "Entrar na loja",
  ],
  [
    1,
    null,
    "Frente de caixa",
    "O próximo|é você.",
    "O caixa já registrou cinco produtos. Só falta passar o energético para fechar a compra.",
    "Ir ao balcão",
  ],
  [
    1,
    0,
    "Atendimento",
    "Cinco itens.|Um a mais.",
    "A venda está em R$ 50,95. No monitor, a lista já mostra cada produto e seu preço.",
    "Passar a lata",
    "5 itens   ·   R$ 50,95",
  ],
  [
    1,
    1,
    "Leitura",
    "Bip. Entrou|na lista.",
    "O código de barras identifica o Monstruoso de 473 ml. Acompanhe a última linha da tela.",
    "Ver a venda",
    "Monstruoso em promoção · R$ 5,99",
  ],
  [
    1,
    2,
    "Carrinho",
    "Tudo à vista.",
    "O Monstruoso já entra em promoção. Com os descontos e o acréscimo, a compra fica em R$ 55,94.",
    "Conferir ajustes",
    "6 itens   ·   R$ 55,94",
  ],
  [
    1,
    2,
    "Preço da venda",
    "Preço|ajustado.",
    "O Monstruoso entra em promoção. Com mais R$ 2,00 de desconto no feijão e R$ 1,00 de acréscimo no leite, o total muda na hora.",
    "Escolher pagamento",
    "R$ 59,94   →   R$ 55,94",
  ],
  [
    1,
    3,
    "Crédito à vista",
    "É só|aproximar.",
    "A maquininha recebe o valor da venda. O cartão se aproxima e o caixa aguarda a resposta.",
    "Acompanhar pagamento",
    "R$ 55,94   ·   Crédito",
  ],
  [
    1,
    3.39,
    "Pagamento",
    "Aguarde|um instante.",
    "A autorização está em andamento. O valor aprovado precisa ser o mesmo que o cliente conferiu no caixa.",
    "Ver confirmação",
    "Processando pagamento",
  ],
  [
    1,
    3.67,
    "Confirmação",
    "Pagamento|aprovado.",
    "O caixa recebeu a confirmação. A impressora já pode entregar o comprovante desta venda simulada.",
    "Imprimir cupom",
    "Aprovado   ·   R$ 55,94",
  ],
  [
    1,
    4,
    "Comprovante",
    "Item por item.",
    "O papel registra os seis produtos, a promoção, o desconto e o acréscimo. O Monstruoso aparece por último.",
    "Seguir a venda",
    "Cupom demonstrativo",
  ],
  [
    1.32,
    null,
    "Depois da venda",
    "Para onde|vai a venda?",
    "Seis produtos prontos para levar. Agora acompanhe a saída do Monstruoso no controle de estoque da loja.",
    "Visitar o estoque",
  ],
  [
    3,
    null,
    "Estoque · Simulação",
    "Uma lata|a menos.",
    "Na simulação, a venda registra uma saída no estoque. Das 24 latas de Monstruoso, restam 23 para vender.",
    "Voltar ao caixa",
    "Monstruoso 473 ml   ·   24 → 23 un.",
  ],
  [
    4,
    null,
    "Operação fiscal",
    "Venda e|documento.",
    "Acompanhe a rotina fiscal no caixa. Nesta demonstração, o cupom é ilustrativo e nenhuma NFC-e é emitida.",
    "Visitar o escritório",
  ],
  [
    5,
    null,
    "Retaguarda · Conceito",
    "Além do|balcão.",
    "Com 23 latas em estoque, a equipe planeja comprar mais 10 para chegar à meta de 33.",
    "Ver a loja inteira",
    "Reposição · +10 latas",
  ],
  [
    6,
    null,
    "Visão geral",
    "Uma loja.|Muitos caminhos.",
    "Do balcão ao escritório, a história de uma única venda passa por toda a loja.",
    "Encerrar o passeio",
  ],
  [
    7,
    null,
    "Monalisa PDV",
    "Agora é|com você.",
    "Agora faça a compra no self-checkout. Passe os produtos, confira a oferta e aproxime o cartão.",
    "Conhecer o self-checkout",
  ],
];
const end = story.length - 1;
document.body.style.height = story.length * 100 + "svh";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const market = $("#market"),
  counter = $("#checkout"),
  opening = $("#opening"),
  poster = $("#poster");
let shop,
  register,
  idx = -1,
  pos = 0,
  goal = 0,
  raf = 0,
  turn = 0,
  drag,
  last = 0;
const orders = [sale(0, 7), sale(1, 0)];
let mode = 0;
let selectedAt = null;
const paymentStep = () => (mode ? 7 : 6);
function selectCredit() {
  if (idx !== paymentStep() || selectedAt !== null) return;
  selectedAt = performance.now();
  idx = -1;
  request();
  if (mode) go(8);
}

const choices = [...document.querySelectorAll(".switch button")];
choices.forEach(
  (button, i) =>
    (button.onclick = () => {
      if (mode === i) return;
      selectedAt = null;
      mode = i;
      if (!(mode ? register : shop)) loadOpening();
      idx = -1;
      pos = goal = 0;
      window.scrollTo({ top: 0, behavior: "instant" });
      history.replaceState(
        null,
        "",
        location.pathname + location.search + (mode ? "#self" : ""),
      );
      links.forEach((b, k) => {
        b.title = (mode ? selfStory : story)[k][2];
        b.setAttribute("aria-label", b.title);
      });
      choices.forEach((btn, k) => btn.setAttribute("aria-pressed", i === k));
      request();
    }),
);
function go(i) {
  gestureUntil = 0;
  window.scrollTo({
    top:
      (Math.max(0, Math.min(end, i)) / end) *
      (document.documentElement.scrollHeight - innerHeight),
    behavior: "instant",
  });
}
$(".brand").onclick = (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  pos = goal = 0;
  selectedAt = null;
  turn = 0;
  go(0);
  request();
};
const links = story.map((step, i) => {
  const b = document.createElement("button");
  b.setAttribute("aria-label", step[2]);
  b.title = step[2];
  b.onclick = () => go(i);
  $("nav").append(b);
  return b;
});
const [back, next] = document.querySelectorAll(".arrows button");
back.onclick = () => go(idx - 1);
next.onclick = () => go(idx + 1);
$("#continue").onclick = () =>
  idx === paymentStep() && selectedAt === null
    ? selectCredit()
    : idx === end
      ? choices[1 - mode].click()
      : go(idx + 1);
window.onkeydown = (e) => {
  if (e.metaKey || e.altKey || e.ctrlKey) return;
  if (["ArrowLeft", "ArrowRight"].includes(e.key))
    go(idx + (e.key === "ArrowRight" ? 1 : -1));
};
function setBadge(value) {
  const badge = $("#badge");
  if (badge.textContent === value) return;
  badge.textContent = value;
  if (!value || reduced.matches) return;
  badge.getAnimations().forEach((effect) => effect.cancel());
  badge.animate(
    [
      { translate: "0 8px", scale: 0.94, backgroundColor: "#16775f" },
      { translate: "0 0", scale: 1.04, offset: 0.52 },
      { scale: 1 },
    ],
    { duration: 370, easing: "ease-out" },
  );
}
function copy(i) {
  if (i === idx) return;
  idx = i;
  turn = 0;
  let [section, title, desc, cta, badge] = (mode ? selfStory : story)[i].slice(
    2,
  );
  if (i === paymentStep()) {
    if (selectedAt === null) {
      section = "Formas de pagamento";
      title = "Como quer|pagar?";
      desc = mode
        ? "Toque em Crédito ou continue rolando para simular a escolha."
        : "Clique em Crédito TEF ou continue rolando para simular a escolha.";
      cta = mode ? "Selecionar crédito" : "Selecionar crédito TEF";
      badge = mode ? "Total · R$ 107,08" : "Total · R$ 55,94";
    } else if (mode) {
      title = "Crédito|à vista.";
      desc = "Crédito selecionado. Confira o valor na maquininha.";
      cta = "Ver maquininha";
      badge = "Crédito · R$ 107,08";
    }
  }
  $("small").textContent = section;
  $("h1").innerHTML = title
    .replace("|", " <br>")
    .replace(/([.?])$/, "<em>$1</em>");
  $("p").textContent = desc;
  $("#continue").textContent = cta;
  setBadge(badge || "");
  delete $("#badge").dataset.count;
  $("output").textContent =
    String(i + 1).padStart(2, "0") + " / " + story.length;
  links.forEach((b, n) =>
    b.setAttribute("aria-current", n === i ? "step" : "false"),
  );
  document.body.classList.toggle(
    "dark",
    (mode ? i <= 1 || (i >= 8 && i <= 11) || i === 15 : i >= 6 && i <= 10) ||
      i === 14,
  );
  back.disabled = !i;
  next.disabled = i === end;
}
const lerp = (a, b, t) => a + (b - a) * t;
function draw(time) {
  raf = 0;
  const dt = last ? (time - last) / 1000 : 1 / 60;
  last = time;
  const diff = goal - pos;
  pos = reduced.matches ? Math.round(goal) : advance(pos, goal, dt, mode);
  const n = Math.min(end - 1, Math.floor(pos)),
    t = pos - n,
    a = (mode ? selfStory : story)[n],
    b = (mode ? selfStory : story)[n + 1];
  const boundary = paymentStep();
  // The click is optional. Forward scrolling selects the highlighted tile.
  const inPayment = pos >= boundary - 0.5 && pos < (mode ? 11.5 : 9.5);
  if (
    selectedAt !== null &&
    (!inPayment ||
      (diff < 0 && goal <= boundary + 0.01 && pos <= boundary + 0.5))
  ) {
    selectedAt = null;
    idx = -1;
  }
  if (
    inPayment &&
    selectedAt === null &&
    pos > boundary + 0.04 &&
    goal > boundary + 0.04
  ) {
    selectedAt = time;
    idx = -1;
  }
  const selected = selectedAt !== null && pos >= boundary - 0.5;
  const choice = Math.round(pos) === boundary;
  copy(mode && pos > 3 && pos < 3.93 ? 3 : Math.round(pos));
  if (
    mode &&
    idx === 3 &&
    $("#badge").dataset.count !== String(cartCount(pos))
  ) {
    const count = cartCount(pos);
    $("#badge").dataset.count = String(count);
    $("h1").innerHTML =
      count > 2
        ? "Item por item<em>.</em>"
        : "Dois pacotes <br>de feijão<em>.</em>";
    $("p").textContent =
      count > 2
        ? "Cada produto entra na lista e o total é atualizado antes da próxima leitura."
        : selfStory[3][4];
    setBadge(count + " itens · " + currency(totals[count]));
  }
  const mix = lerp(a[1] === null ? 0 : 1, b[1] === null ? 0 : 1, t);
  let phase = lerp(a[1] ?? b[1] ?? 0, b[1] ?? a[1] ?? 0, t);
  if (mode && n === 3) phase = 2 - 1.88 * Math.pow(t, 4);
  if (mode && n === 7) phase = 2 + Math.max(0, (t - 0.44) / 0.56);
  const elapsed = selected ? Math.max(0, time - selectedAt) : 0;
  const approach = reduced.matches
    ? 1
    : Math.min(1, Math.max(0, (elapsed - 490) / 900));
  if (!mode && pos >= 5 && pos < 7)
    phase = selected
      ? 2 + approach + 0.39 * Math.max(0, pos - 6) * approach
      : 2;
  if (!mode && selected && pos >= 7 && pos < 7.5 && approach < 1)
    phase = 2 + approach * (phase - 2);
  if (selected && !mode && approach < 1) request();
  market.style.opacity = 1 - mix;
  counter.style.opacity = mix;
  market.style.transform = "scale(" + (1 + 0.22 * mix) + ")";
  counter.style.transform = "scale(" + (1 - 0.16 * (1 - mix)) + ")";
  let shopTime = lerp(a[0], b[0], t);
  if (!mode && n === 9) shopTime = b[0];

  if (mode && n === 14) shopTime = lerp(5, 6, t);
  if (shop && mix < 1) shop(shopTime, turn, mode);
  if (register && mix > 0)
    register(
      mode,
      phase,
      turn,
      orders[mode],
      mode ? pos : undefined,
      choice,
      selected,
      reduced.matches ? undefined : pos,
    );
  // Keep the opening shot in place until the corresponding renderer has drawn.
  // A separate image prevents a previous cart from flashing during a slow decode.
  const ready = mix > 0.5 ? register : shop;
  const intro = idx === 0 || (!mode && idx === 1);
  opening.hidden = !!ready || !intro;
  poster.hidden = !!ready || intro;
  const zoom = $("#interface");
  const focus = mode ? 6 : 4;
  const blend = Math.max(0, 1 - Math.abs(pos - focus) * 5);
  // Clear the scene before the full-screen capture becomes readable.
  $("section").style.opacity = Math.max(0, 1 - blend * 2.2);
  zoom.hidden = blend <= 0;
  zoom.style.pointerEvents = blend > 0.65 ? "auto" : "none";
  if (blend > 0) {
    zoom.style.opacity = Math.min(1, blend * 1.45);
    zoom.style.transform = "scale(" + (0.65 + 0.35 * blend) + ")";
    if (zoom.dataset.mode !== String(mode)) {
      zoom.dataset.mode = String(mode);
      zoom.querySelector("img").src = posterURL(mode ? "self1" : "pdv1-7");
    }
  }
  if (!poster.hidden) {
    const src = choice
      ? mode
        ? "self2"
        : "pdv2"
      : mode
        ? idx < 2 || idx === 15
          ? "self0"
          : idx === 2
            ? "selfPrimeiro"
            : idx === 3
              ? "selfDois"
              : idx === 7
                ? "self2"
                : phase < 0.965
                  ? "selfAntes"
                  : phase < 2.48
                    ? "self1"
                    : phase < 3.65
                      ? "self2"
                      : "self3"
        : mix > 0.5
          ? phase < 0.965
            ? "pdvAntes"
            : phase < 2.48
              ? "pdv1-7"
              : phase < 3.65
                ? "pdv2"
                : "pdv3"
          : "pdv1-7";
    const key = choice ? src + selected : src;
    if (poster.dataset.src !== key) {
      poster.src = "./screens/" + src + ".png";
      poster.dataset.src = key;
      if (choice) {
        const currentMode = mode;
        poster
          .decode()
          .then(() => {
            if (poster.dataset.src === key)
              poster.src = paymentScreen(
                poster,
                currentMode,
                orders[currentMode],
                selected,
              ).toDataURL();
          })
          .catch(() => {});
      }
    }
  }
  if (!reduced.matches && pos !== goal) request();
  if (!raf) last = 0;
}
function posterURL(src) {
  return "./screens/" + src + ".png";
}
function request() {
  if (!raf) raf = requestAnimationFrame(draw);
}
// If a fling has queued several chapters, reversing should start from the
// visible shot. Keep native scrolling for keyboard, scrollbar and resize.
let gestureUntil = 0;
function noteGesture() {
  gestureUntil = performance.now() + 300;
}
for (const type of ["wheel", "touchmove"])
  window.addEventListener(type, noteGesture, { passive: true });
function sync(event) {
  const previous = goal;
  goal = Math.min(
    end,
    Math.max(
      0,
      (end * scrollY) / (document.documentElement.scrollHeight - innerHeight),
    ),
  );
  const delta = goal - previous;
  if (
    event?.type === "scroll" &&
    performance.now() < gestureUntil &&
    Math.abs(goal - pos) > 0.18 &&
    delta * (goal - pos) < 0
  ) {
    goal = Math.min(end, Math.max(0, pos + delta));
    go(goal);
  }
  request();
}
const visual = $("#visual");
visual.onpointerdown = (e) => {
  visual.setPointerCapture(e.pointerId);
  drag = [turn, e.clientX];
};
visual.onpointermove = (e) => {
  if (drag) {
    turn = drag[0] + ((drag[1] - e.clientX) * 4) / visual.clientWidth;
    request();
  }
};
visual.onpointerup = (e) => {
  if (
    idx === paymentStep() &&
    drag &&
    Math.abs(e.clientX - drag[1]) < 8 &&
    register?.creditHit(e.clientX, e.clientY)
  )
    selectCredit();
};
visual.onlostpointercapture = () => (drag = null);
$("#interface button").onclick = () => go((mode ? 6 : 4) + 1);
window.onscroll = window.onresize = sync;
function loadOpening() {
  opening.src = "./screens/abertura-" + (mode ? "self" : "loja") + ".webp";
}
if (location.hash === "#self") choices[1].click();
else loadOpening();
sync();
pos = goal;
try {
  const { store } = await import("./store.js");
  shop = await store(market);
  request();
} catch (e) {
  console.warn("Visita em imagens", e);
}
try {
  const { studio } = await import("./scene.js");
  const paths = ["pdvAntes", "pdv1-7", "pdv2", "pdv3"].map(
    (name) => "./screens/" + name + ".png",
  );
  const urls = [];
  urls[15] = paths[0];
  urls[1] = paths[1];
  urls[2] = paths[2];
  urls[3] = paths[3];
  for (const [i, name] of [
    [16, "selfAntes"],
    [5, "self1"],
    [6, "self2"],
    [7, "self3"],
  ])
    urls[i] = "./screens/" + name + ".png";
  urls[19] = "./screens/selfVazio.png";
  urls[4] = "./screens/self0.png";
  urls[17] = "./screens/selfPrimeiro.png";
  urls[18] = "./screens/selfDois.png";
  register = await studio(counter, urls);
  request();
} catch (e) {
  console.warn("Caixa em imagens", e);
}
