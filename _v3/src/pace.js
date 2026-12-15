// Native scrolling sets a destination, never the playback velocity. Give
// short chapters (e.g. scan -> bag) their own share of the running time.
export function makePace(chapters, end) {
  const tripSeconds = 24;
  const chapterSeconds = 1.05;
  const secondsPerUnit = (tripSeconds - chapterSeconds * chapters.length) / end;
  const rates = chapters.map(({ from }, i) => {
    const span = (chapters[i + 1]?.from ?? end) - from;
    return span / (chapterSeconds + secondsPerUnit * span);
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
    const desired = Math.min(limit, Math.abs(gap) * 10);
    const speed = Math.abs(velocity);
    const next =
      speed +
      (desired - speed) * (1 - Math.exp(-dt * (desired < speed ? 16 : 10)));
    velocity = Math.sign(gap) * Math.min(next, Math.abs(gap) / dt);
    return Math.abs(velocity) * dt >= Math.abs(gap)
      ? target
      : position + velocity * dt;
  };
}

// The title is already visible during the approach. Reserve reading time
// for the caption once the camera has stopped, even with reduced motion.
export function readingTime(text) {
  const words = text.trim().split(/\s+/).length;
  return Math.min(5000, Math.max(3100, 1100 + words * 205));
}
