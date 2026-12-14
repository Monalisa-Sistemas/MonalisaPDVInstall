// Seconds per chapter at normal scroll speed. The self tour crosses the
// whole shop in two chapters, where the staffed checkout uses four.
const durations = [
  [
    1.45, 0.74, 0.8, 0.84, 1.05, 0.9, 1.52, 0.85, 0.76, 0.78, 1.44, 1.25, 1.35,
    1.52, 0.94,
  ],
  [
    0.93, 0.92, 0.83, 1.85, 0.91, 0.85, 0.95, 1.28, 0.94, 0.76, 0.74, 0.86,
    1.98, 2.12, 1.48,
  ],
];

export function advance(position, target, seconds, mode) {
  const diff = target - position;
  const distance = Math.abs(diff);
  if (distance < 0.003) return target;
  // Let slow renderers catch up, but never cross a chapter in one frame.
  const dt = Math.min(0.32, Math.max(0, seconds));
  const times = durations[mode];
  const i = Math.min(times.length - 1, Math.floor(position));
  const offset = position - i;
  // Blend rates across the boundaries, with no mandatory pause at a stop.
  const neighbour =
    offset < 0.5 ? Math.max(0, i - 1) : Math.min(times.length - 1, i + 1);
  const duration =
    times[i] +
    (times[neighbour] - times[i]) *
      Math.max(0, Math.abs(offset - 0.5) - 0.3) *
      2.5;
  const fast = Math.min(1, Math.max(0, (distance - 0.5) / 3));
  let speed = (1 + 0.86 * fast) / duration;
  // Leave time to see credit selected before the card reaches the reader.
  const payment = mode ? 7 : 6;
  if (position >= payment && position < payment + 1)
    speed = Math.min(speed, mode ? 0.96 : 0.82);
  // Track the sign at a slower rate, without freezing the camera.
  const officeDistance = Math.abs(position - (mode ? 14 : 13));
  if (officeDistance < 0.38) {
    const blend = Math.min(1, (0.38 - officeDistance) / 0.22);
    speed +=
      (Math.min(speed, mode ? 0.34 : 0.42) - speed) *
      blend *
      blend *
      (3 - 2 * blend);
  }
  if (diff < 0) speed = Math.min(4.4, 2.1 + fast * 2.3);
  const step = Math.min(0.28, speed * dt, distance * (1 - Math.exp(-dt * 12)));
  return position + Math.sign(diff) * step;
}
