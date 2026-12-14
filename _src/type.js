// Fit the font size, never the horizontal scale of the letters.
export function fitType(
  ctx,
  value,
  size,
  width,
  weight = 700,
  family = "Manrope, sans-serif",
) {
  const font = (px) => weight + " " + px + "px " + family;
  ctx.font = font(size);
  const measured = ctx.measureText(value).width;
  if (measured > width) ctx.font = font((size * width) / measured);
}
