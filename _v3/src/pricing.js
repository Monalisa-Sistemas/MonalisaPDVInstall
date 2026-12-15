// All prices are in cents. Round weighed products per line.
export const money = (cents) => (cents / 100).toFixed(2).replace(".", ",");
export const canPrice = 899;
export const canDiscount = 300;
export const selfLines = [
  ["Arroz branco tipo 1", 1, 2490],
  ["Feijão carioca", 2, 849],
  ["Leite integral", 2, 499],
  ["Óleo de soja", 1, 789],
  ["Macarrão espaguete", 1, 479],
  ["Banana-prata", 0.742, 699],
  ["Tomate italiano", 0.486, 899],
  ["Iogurte de morango", 2, 349],
  ["Pão de forma integral", 1, 1090],
  ["Monstruoso 473 ml", 1, canPrice],
];
export const selfFee = 70;
export const selfTotals = [0];
export function discountAt(count) {
  return (
    (count >= 4 ? 50 : 0) +
    (count >= 9 ? 100 : 0) +
    (count >= 10 ? canDiscount : 0)
  );
}
let subtotal = 0;
for (const [, qty, cents] of selfLines) {
  subtotal += Math.round(qty * cents);
  const count = selfTotals.length;
  selfTotals.push(subtotal - discountAt(count) + (count >= 9 ? selfFee : 0));
}
export const selfTotal = selfTotals.at(-1);
export const selfDiscount = discountAt(selfLines.length);
