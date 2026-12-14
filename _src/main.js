import { paymentScreen } from "./payment-screen.js";
import { sale, currency, receipt, adjustments as options } from "./receipt.js";
let order = sale(0, 0);
const $ = (s) => document.querySelector(s);
const adjustments = [...document.querySelectorAll("#adjust button")];
const amounts = options.map((row) => row[1]);
function calculate() {
  const mask = adjustments.reduce(
    (m, btn, i) =>
      btn.getAttribute("aria-pressed") === "true" ? m | (1 << i) : m,
    0,
  );
  order = sale(mode, mask);
  $("output").textContent = "Total simulado  ·  " + currency(order.total);
  if (!mode && index === 2) $("#fallback").src = urls[mask ? 7 + mask : 1];
  draw();
}
adjustments.forEach((btn, i) => {
  btn.append(
    Object.assign(document.createElement("span"), {
      textContent: (amounts[i] > 0 ? "+" : "") + currency(amounts[i]),
    }),
  );
  btn.onclick = () => {
    btn.setAttribute(
      "aria-pressed",
      btn.getAttribute("aria-pressed") !== "true",
    );
    calculate();
  };
});
const modes = [...document.querySelectorAll("nav button")];
const urls = ["pdv", "self"].flatMap((name) =>
  [0, 1, 2, 3].map((i) => "./screens/" + name + i + ".png"),
);
for (let i = 1; i <= 7; i++) urls.push("./screens/pdv1-" + i + ".png");
urls.push("./screens/pdvAntes.png", "./screens/selfAntes.png");
const chapters = ["Início", "Leitura", "Carrinho", "Pagamento", "Cupom"];
const story = [
  [
    [
      "Monalisa",
      "PDV",
      "Cinco produtos já estão na venda. Passe a última lata pelo leitor e acompanhe o fechamento.",
      "Ler último item",
    ],
    [
      "Self-",
      "checkout",
      "Nove produtos no carrinho. Falta só o Monster para fechar a compra no totem.",
      "Ler último item",
    ],
  ],
  [
    [
      "Leitura",
      "no caixa",
      "Arraste a lata para a esquerda para ler o código de barras e ver o energético na venda.",
      "Ver produtos",
    ],
    [
      "É só",
      "passar",
      "Arraste a lata para a esquerda e veja o energético entrar no carrinho.",
      "Ver carrinho",
    ],
  ],
  [
    [
      "Venda",
      "em tela",
      "Simule os ajustes e compare com a venda original de R$ 59,94.",
      "Ir ao pagamento",
    ],
    [
      "Seu",
      "carrinho",
      "Compare o carrinho de R$ 107,08 com outros valores nesta simulação.",
      "Ir ao pagamento",
    ],
  ],
  [
    [
      "Crédito",
      "à vista",
      "Aproxime o cartão da maquininha para simular o pagamento da venda.",
      "Aproximar cartão",
    ],
    [
      "Pague",
      "por toque",
      "O cliente escolhe crédito na tela e aproxima o cartão para simular o pagamento.",
      "Aproximar cartão",
    ],
  ],
  [
    [
      "Venda",
      "concluída",
      "Pagamento aprovado. O operador já pode entregar o cupom e atender o próximo cliente.",
      "Testar self-checkout",
    ],
    [
      "Compra",
      "concluída",
      "Pagamento aprovado. Retire o cupom no totem e leve suas compras.",
      "Testar PDV tradicional",
    ],
  ],
];
let mode = location.hash === "#self" ? 1 : 0,
  index = -1,
  render,
  turn = 0,
  frame = 0,
  position = 0,
  target = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const steps = chapters.map((name, i) => {
  const el = document.createElement("button");
  el.textContent = name;
  el.onclick = () => go(i, true);
  $("#steps").append(el);
  return el;
});
let creditChosen = false;
function chooseCredit() {
  if (index !== 3 || creditChosen) return;
  creditChosen = true;
  $("#action").textContent = "Aproximar cartão";
  $("#hint").textContent = "← Deslize o cartão";
  $("h1").innerHTML = "Crédito <br>à vista<em>.</em>";
  $("p").textContent =
    "Aproxime o cartão para simular o pagamento de " +
    currency(order.total) +
    ".";
  draw();
}
let paymentElapsed = 0;
let paymentStart = 0,
  paid = false;
const status = document.querySelector("#paymentStatus");
function resetPayment() {
  creditChosen = false;
  paymentStart = 0;
  paid = false;
  status.hidden = true;
  $("#action").disabled = false;
}
function pay() {
  if (paymentStart || !creditChosen) return;
  paymentElapsed = 0;
  paymentStart = performance.now();
  $("#action").disabled = true;
  status.hidden = false;
  draw();
}
function go(i, skip = false) {
  if (i === 4 && index === 3 && !paid && !skip) {
    if (!creditChosen) chooseCredit();
    pay();
    return;
  }
  if (i !== 4 || skip) {
    resetPayment();
    if (i === 3 && index === 3) {
      index = -1;
      update();
    }
  }
  if (i === 4 && skip) paid = true;

  window.scrollTo({
    top:
      (Math.max(0, Math.min(i, 4)) *
        (document.documentElement.scrollHeight - innerHeight)) /
      4,
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
function select(i) {
  resetPayment();
  if (mode !== i) order = sale(i, 0);
  mode = i;
  turn = 0;
  index = -1;
  update();
}
modes.forEach((btn, i) => (btn.onclick = () => select(i)));
const prev = $("#arrows button"),
  next = $("#arrows button:last-child");
prev.onclick = () => go(index - 1);
next.onclick = () => go(index + 1);
$("#action").onclick = () => {
  if (index === 3 && !creditChosen) return chooseCredit();
  if (index === 4) {
    select(1 - mode);
    go(0);
  } else go(index + 1);
};
const modal = $("dialog"),
  photo = $("dialog img");
$("#zoom").onclick = $("#spot").onclick = () => {
  photo.src = (index === 3 && render?.paymentPreview()) || $("#fallback").src;
  photo.classList.remove("full");
  $("#size").textContent = "Ampliar";
  $("dialog b").textContent =
    modes[mode].textContent +
    (order.mask &&
    (index === 4 || (mode && index !== 3) || (!render && index === 3))
      ? " · Venda original, sem a simulação"
      : " · Dados fictícios");
  modal.showModal();
};
const slip = $("#slip");
$("#receipt").onclick = () => {
  const preview = $("#paperPreview");
  preview.src = receipt(order).toDataURL();
  preview.setAttribute(
    "aria-label",
    "Cupom simulado · Total " + currency(order.total),
  );
  slip.showModal();
};
$("#slip button").onclick = () => slip.close();
slip.onclick = (e) => {
  if (e.target === slip) slip.close();
};
photo.onclick = $("#size").onclick = () => {
  $("#size").textContent = photo.classList.toggle("full")
    ? "Ajustar"
    : "Ampliar";
};
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
window.onkeydown = (e) => {
  if (modal.open || slip.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft")
    go(index + (e.key === "ArrowRight" ? 1 : -1));
};
const canvas = $("canvas");
let drag,
  swipe = 0;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX, turn];
};
canvas.onpointermove = (e) => {
  if (drag) {
    const delta = (drag[0] - e.clientX) / canvas.clientWidth;
    if (index === 1 || index === 3)
      swipe = Math.max(0, Math.min(0.47, delta * 1.4));
    else turn = drag[1] + delta * 5;
    draw();
  }
};
canvas.onpointerup = (event) => {
  if (
    index === 3 &&
    !creditChosen &&
    render?.creditHit(event.clientX, event.clientY)
  )
    return chooseCredit();
  if (swipe > 0.27) go(index + 1);
};
canvas.onlostpointercapture = () => {
  drag = null;
  swipe = 0;
  draw();
};
function draw() {
  if (!frame)
    frame = requestAnimationFrame(() => {
      frame = 0;
      position = reduced.matches
        ? Math.round(target)
        : position + 0.28 * (target - position);
      if (Math.abs(target - position) < 0.004) position = target;
      if (paymentStart) {
        const now = performance.now();
        paymentElapsed += Math.min(180, now - paymentStart);
        paymentStart = now;
        const elapsed = paymentElapsed;
        const state =
          elapsed < 900
            ? "Aproximando cartão"
            : elapsed < 2550
              ? "Processando pagamento"
              : "Pagamento aprovado";
        const changed = status.textContent !== state;
        if (changed) status.textContent = state;
        const phase = reduced.matches
          ? elapsed < 900
            ? 0
            : elapsed < 2550
              ? 0.32
              : 0.64
          : Math.min(0.74, elapsed / 5000);
        if (render && (!reduced.matches || changed))
          render(mode, 3 + phase, turn, order, undefined, false, true);
        if (elapsed < 3900) {
          draw();
          return;
        }
        paymentStart = 0;
        paid = true;
        status.hidden = true;
        $("#action").disabled = false;
        position = 3.74;
        go(4);
        update();
      } else if (render)
        render(
          mode,
          index === 3 && !creditChosen
            ? 2
            : Math.min(4, position + (index === 3 ? swipe * 0.32 : swipe)),
          turn,
          order,
          undefined,
          index === 3,
          index === 3 && creditChosen,
        );
      if (!reduced.matches && position !== target) draw();
    });
}
function update() {
  const previousTarget = target;
  target = Math.max(
    0,
    Math.min(
      4,
      (scrollY * 4) / (document.documentElement.scrollHeight - innerHeight),
    ),
  );
  if (
    (paymentStart && target < 2.85) ||
    (paid && target <= 3.01 && target < previousTarget)
  )
    resetPayment();
  if (!creditChosen && !paid && target > 3.04 && index === 3) chooseCredit();
  if (!paid && target > 3.12 && index === 3 && !paymentStart) pay();
  if (paymentStart) return;
  const i = Math.round(target);
  if (index !== i) {
    index = i;
    if (i !== 3) creditChosen = false;
    turn = 0;
    $("#adjust").hidden = i !== 2;
    if (i === 4) paid = true;
    if (i === 0) order = sale(mode, 0);
    $("#receipt").hidden = i !== 4;
    $("#hint").textContent =
      i === 1
        ? "←  Deslize a lata"
        : i === 3
          ? "←  Deslize o cartão"
          : "↔  Arraste para girar";
    document.body.dataset.step = i;
    const [a, b, p, cta] = story[i][mode];
    $("small").textContent =
      ["Caixa tradicional", "Autoatendimento"][mode] + "  /  " + chapters[i];
    $("h1").innerHTML =
      a + (a.endsWith("-") ? "" : " ") + "<br>" + b + "<em>.</em>";
    $("p").textContent =
      !render && i === 1
        ? "O leitor identifica o energético. Confira o produto na lista da venda."
        : p;
    $("#action").textContent = cta;
    $("#count").innerHTML = "0" + (i + 1) + " <span>/ 05</span>";
    modes.forEach((btn, k) => btn.setAttribute("aria-pressed", k === mode));
    steps.forEach((btn, k) =>
      btn.setAttribute("aria-current", k === i ? "step" : "false"),
    );
    prev.disabled = i === 0;
    next.disabled = i === 4;
    $("#fallback").src =
      urls[i < 2 ? 15 + mode : mode * 4 + [0, 1, 1, 2, 3][i]];
    if (i === 3 && !render) {
      const preview = $("#fallback");
      preview
        .decode()
        .then(() => {
          if (index === 3 && !render)
            preview.src = paymentScreen(
              preview,
              mode,
              order,
              creditChosen,
            ).toDataURL();
        })
        .catch(() => {});
    }
    if (i === 2) {
      adjustments.forEach((btn, k) =>
        btn.setAttribute("aria-pressed", !!(order.mask & (1 << k))),
      );
      calculate();
    }
    if (i >= 3)
      $("p").textContent =
        (i === 3
          ? render
            ? "Deslize o cartão para pagar "
            : "Simule o pagamento de "
          : "Pagamento aprovado de ") +
        currency(order.total) +
        (i === 3
          ? " por aproximação nesta simulação."
          : " . Confira os itens e ajustes no cupom."
        ).replace(" .", ".");
    if (i === 3 && !creditChosen) {
      $("h1").innerHTML = "Como quer <br>pagar<em>?</em>";
      $("#action").textContent = mode
        ? "Selecionar crédito"
        : "Selecionar crédito TEF";
      $("#hint").textContent = mode
        ? "Toque em Crédito"
        : "Toque em Crédito TEF";
      $("p").textContent =
        "Escolha o crédito à vista para simular o pagamento de " +
        currency(order.total) +
        ".";
    }
  }
  draw();
}
window.onscroll = window.onresize = update;
update();
function fallback() {
  render = null;
  canvas.hidden = true;
  $("#hint").hidden = true;
  $("#fallback").hidden = false;
  index = -1;
  update();
}
canvas.addEventListener("webglcontextlost", fallback);
fallback();
try {
  const { studio } = await import("./scene.js");
  render = await studio(canvas, urls);
  canvas.hidden = false;
  $("#hint").hidden = false;
  $("#fallback").hidden = true;
  index = -1;
  update();
  draw();
} catch (error) {
  console.warn("Modo de imagens", error);
  fallback();
}
