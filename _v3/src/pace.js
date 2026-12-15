// Native scrolling sets a destination, never the playback velocity. Give
// short chapters (e.g. scan -> bag) their own share of the running time.
export function makePace(chapters, end) {
  const secondsPerUnit = (12.1 - 0.46 * chapters.length) / end;
  const rates = chapters.map(({ from }, i) => {
    const span = (chapters[i + 1]?.from ?? end) - from;
    return span / (0.46 + secondsPerUnit * span);
  });
  let velocity = 0;
  return function advance(position, target, elapsed, reduced = false) {
    const gap = target - position;
    if (reduced || Math.abs(gap) < 0.0005) {
      velocity = 0;
      return target;
    }
    // Discard old momentum on a reversal. Clamp catch-up after an idle
    // tab or a late frame, then ease into the new chapter's speed.
    if (velocity * gap < 0) velocity = 0;
    const dt = Math.min(elapsed, 0.05);
    const i = chapters.findLastIndex(
      ({ from }) => position > from || (position === from && gap > 0),
    );
    const limit = rates[Math.max(0, i)];
    const desired = Math.min(limit, Math.abs(gap) * 12);
    const speed = Math.abs(velocity);
    const next =
      speed +
      (desired - speed) * (1 - Math.exp(-dt * (desired < speed ? 22 : 15)));
    velocity = Math.sign(gap) * Math.min(next, Math.abs(gap) / dt);
    return Math.abs(velocity) * dt >= Math.abs(gap)
      ? target
      : position + velocity * dt;
  };
}
