// Piezo pulse, short ring-down and two much quieter reflections off the counter.
export function scannerSamples(rate) {
  const data = new Float32Array(Math.ceil(rate * 0.165));
  const tau = 2 * Math.PI;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const phase = tau * (3030 * t + 0.23 * (1 - Math.exp(-t / 0.0015)));
    const pulse =
      (1 - Math.exp(-t / 0.0013)) * Math.exp(-Math.max(0, t - 0.082) / 0.0043);
    const drive =
      Math.sin(phase) +
      0.099 * Math.sin(2 * phase + 0.33) +
      0.061 * Math.sin(3 * phase + 0.86);
    const resonance = 0.13 * Math.sin(tau * 2690 * t) * Math.exp(-t / 0.009);
    data[i] =
      0.093 * (pulse * drive + resonance) +
      0.115 * (data[i - Math.round(0.0061 * rate)] || 0) +
      0.054 * (data[i - Math.round(0.019 * rate)] || 0);
  }
  return data;
}
let pulse;
export function scan(context) {
  if (!pulse) {
    const data = scannerSamples(context.sampleRate);
    pulse = context.createBuffer(1, data.length, context.sampleRate);
    pulse.copyToChannel(data, 0);
  }
  const source = context.createBufferSource();
  source.buffer = pulse;
  source.connect(context.destination);
  source.start();
}

// Local Foley. Short mono layers share an audio clock and continue playing
// independently of frame rate. 16 kHz is enough for the ambient tracks, while
// the foreground scanner above keeps the full output sample rate.
const rate = 16000;
const tau = Math.PI * 2;
const mixers = new WeakMap();
function smooth(from, to, x) {
  const a = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return a * a * (3 - 2 * a);
}

async function soundscape(context) {
  const chunks = [];
  let seed = 76431;
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const noise = () => 2 * random() - 1;
  const envelope = (t, d) => smooth(0, 0.018, t) * (1 - smooth(0.68 * d, d, t));
  function track(seconds) {
    const buffer = context.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    function layer(offset, duration, sample) {
      const at = Math.round(offset * rate);
      const count = Math.min(Math.round(duration * rate), data.length - at);
      for (let first = 0; first < count; first += 4096) {
        const limit = Math.min(first + 4096, count);
        chunks.push(() => {
          for (let i = first; i < limit; i++)
            data[at + i] += sample(i / rate, duration);
        });
      }
    }
    return { buffer, layer };
  }
  // Two surfaces of the same shoe. Heel strike, then a softer toe and a
  // short, filtered sole scrape. The impulse starts and ends at zero.
  function step(target, at, level) {
    const note = 77 + random() * 37;
    let sole = 0;
    target.layer(at, 0.24, (t, d) => {
      const heel = (1 - Math.exp(-680 * t)) * Math.exp(-41 * t);
      const toe = Math.max(0, t - 0.064);
      const scrape = (1 - Math.exp(-70 * toe)) * Math.exp(-25 * toe);
      sole += 0.28 * (noise() - sole);
      return (
        level *
        (1 - smooth(0.18, d, t)) *
        (heel *
          (0.064 * Math.sin(tau * (note * t - 0.41 * Math.exp(-80 * t))) +
            0.052 * sole) +
          scrape * (0.093 * sole + 0.022 * Math.sin(tau * note * 1.37 * t)))
      );
    });
  }
  const street = track(13.7),
    shop = track(11.8),
    door = track(0.93);
  let gust = 0,
    air = 0;
  street.layer(0, 13.7, (t, d) => {
    gust += 0.039 * (noise() - gust);
    air += 0.18 * (noise() - air);
    const swell =
      0.68 +
      0.22 * Math.cos((2 * tau * t) / d) +
      0.12 * Math.sin((5 * tau * t) / d);
    return (
      (gust * 0.068 + air * 0.009) *
      swell *
      smooth(0, 0.21, t) *
      smooth(0, 0.25, d - t)
    );
  });
  // Distant birds heard from the pavement, each note has its own pitch sweep.
  for (const [at, pitch] of [
    [1.1, 2410],
    [1.28, 2240],
    [6.1, 1920],
    [9.4, 2370],
    [9.61, 2120],
  ]) {
    street.layer(
      at,
      0.166,
      (t, d) =>
        0.005 *
        envelope(t, d) *
        Math.sin(
          tau * (pitch * t + (345 * t * t) / d) + 0.7 * Math.sin(54 * t),
        ),
    );
  }
  // Passing trolley, intermittent wheel vibrations over tile joints.
  function trolley(target, at, level) {
    let rumble = 0;
    target.layer(at, 3.74, (t, d) => {
      rumble += 0.124 * (noise() - rumble);
      const rattle =
        Math.max(0, Math.cos(t * 49 + 0.52 * Math.sin(t * 11))) ** 6;
      return (
        level *
        Math.sin((Math.PI * t) / d) ** 2 *
        rumble *
        (0.023 + 0.012 * rattle)
      );
    });
    for (let i = 0; i < 8; i++)
      for (const delay of [0, 0.08]) {
        const pitch = 155 + random() * 75;
        target.layer(
          at + i * 0.445 + delay,
          0.102,
          (t) =>
            level *
            (0.49 + 0.43 * Math.sin(i * 0.448)) *
            Math.sin(tau * pitch * t) *
            Math.exp(-53 * t) *
            0.017,
        );
      }
  }
  trolley(street, 3.13, 0.72);
  trolley(shop, 5.1, 1);
  // Soft refrigerator airflow with a distant, nonverbal murmur. Each burst
  // is a short voiced resonance with gently drifting pitch and irregular gaps.
  let fan = 0;
  shop.layer(0, 11.8, (t, d) => {
    fan += 0.068 * (noise() - fan);
    return (
      (0.046 * fan + 0.0024 * Math.sin(tau * 120 * t)) *
      smooth(0, 0.3, t) *
      smooth(0, 0.35, d - t)
    );
  });
  for (let j = 0; j < 5; j++) {
    const base = 118 + random() * 89;
    let at = 0.1 + random() * 0.62;
    while (at < 11) {
      const pitch = base * (0.9 + 0.21 * random());
      const duration = 0.15 + random() * 0.28;
      const level = 0.0013 + 0.0024 * random();
      shop.layer(at, duration, (t, d) => {
        const a = tau * pitch * t + 0.84 * Math.sin(13 * t);
        return (
          envelope(t, d) *
          level *
          (Math.sin(a) +
            0.62 * Math.sin(2 * a) +
            0.46 * Math.sin(3 * a) +
            0.19 * Math.sin(5 * a))
        );
      });
      at += duration + 0.035 + random() ** 3 * 1.22;
    }
  }
  for (const [target, start, beat, level] of [
    [street, 0.34, 0.54, 0.66],
    [street, 8.6, 0.5, 0.39],
    [shop, 1.4, 0.48, 0.52],
    [shop, 8.8, 0.42, 0.32],
  ]) {
    for (let i = 0; i < 6; i++)
      step(
        target,
        start + i * beat + random() * 0.03,
        level * (0.49 + 0.45 * Math.sin(i * 0.62)),
      );
  }
  let rail = 0;
  door.layer(0, 0.93, (t, d) => {
    rail += 0.32 * (noise() - rail);
    return (
      Math.sin((Math.PI * t) / d) ** 2 *
      (0.042 * rail + 0.009 * Math.sin(tau * (175 * t + 17 * Math.sin(3 * t))))
    );
  });
  step(door, 0.68, 0.41);
  // Keep the first click responsive even on low-end phones. Generate the
  // tracks once, in small tasks, then reuse them after muting or tab changes.
  let start = performance.now();
  for (const fill of chunks) {
    fill();
    if (performance.now() - start >= 4) {
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise((resolve) => setTimeout(resolve, 0));
      start = performance.now();
    }
  }
  return { street: street.buffer, shop: shop.buffer, door: door.buffer };
}

function startMixer(context, position, buffers) {
  const output = context.createGain();
  output.gain.value = 0;
  output.connect(context.destination);
  function play(key, loop) {
    const source = context.createBufferSource(),
      gain = context.createGain();
    source.buffer = buffers[key];
    source.loop = loop;
    source.connect(gain).connect(output);
    source.start();
    return { source, gain: gain.gain };
  }
  const street = play("street", true),
    shop = play("shop", true);
  let previous = position,
    lastDoor = -1;
  function update(p) {
    const now = context.currentTime;
    const indoor = smooth(0.43, 0.91, p);
    const focus =
      1 -
      0.45 * smooth(1.39, 2, p) +
      0.18 * smooth(2.34, 2.95, p) -
      0.29 * smooth(4.18, 4.89, p);
    street.gain.setTargetAtTime(1 - indoor, now, 0.09);
    shop.gain.setTargetAtTime(indoor * focus, now, 0.09);
    if (
      ((previous < 0.26 && p >= 0.26) || (previous > 0.58 && p <= 0.58)) &&
      now - lastDoor > 0.92
    ) {
      play("door", false);
      lastDoor = now;
    }
    previous = p;
  }
  output.gain.linearRampToValueAtTime(1, context.currentTime + 0.18);
  return {
    update,
    stop() {
      const now = context.currentTime;
      output.gain.cancelScheduledValues(now);
      output.gain.setTargetAtTime(0, now, 0.012);
      street.source.stop(now + 0.07);
      shop.source.stop(now + 0.07);
      shop.source.onended = () => output.disconnect();
    },
  };
}

// Call from the sound switch, visibilitychange and the story's paint function.
export function ambience(context, p, enabled) {
  if (!context || context.state === "closed") return;
  let state = mixers.get(context);
  if (!enabled) {
    if (state) {
      state.enabled = false;
      state.mixer?.stop();
      state.mixer = null;
    }
    return;
  }
  if (!state) {
    state = { enabled: true, position: p, mixer: null, buffers: null };
    mixers.set(context, state);
    state.loading = soundscape(context).then((buffers) => {
      state.buffers = buffers;
      if (state.enabled && context.state !== "closed")
        ambience(context, state.position, true);
    });
  }
  state.position = p;
  state.enabled = true;
  if (!state.buffers) return state.loading;
  state.mixer ??= startMixer(context, p, state.buffers);
  state.mixer.update(p);
}
// Cue at a crossing only. Seeking backwards rearms it without triggering any sound.
export function cues(context, self, last, p) {
  if (p <= last) return;
  const crossing = (x) => last < x && p >= x;
  if (crossing(self ? 7.945 : 3.93)) scan(context);
  const cart = self ? 9 : 5;
  if (crossing(cart + 3.36)) playEffect(context, "success");
  if (crossing(cart + 3.55)) playEffect(context, "feed");
  if (crossing(cart + 3.99)) playEffect(context, "cut");
}

// Procedural foreground cues. Use the same deterministic rendering for the
// portable preview and its offline movie, without fetching any audio.
export function effectSamples(type, rate) {
  const seconds = { success: 0.552, feed: 0.49, cut: 0.17 }[type];
  const samples = new Float32Array(Math.ceil(seconds * rate));
  let seed = 245271,
    filtered = 0,
    phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate;
    let value = 0;
    if (type === "success") {
      // Two bright notes with a rounded attack, soft overtone and short reflection.
      for (const [onset, hz, gain] of [
        [0, 987.77, 0.058],
        [0.096, 1479.98, 0.069],
      ]) {
        const a = t - onset;
        if (a < 0) continue;
        const w = tau * hz * a;
        value +=
          gain *
          smooth(0, 0.005, a) *
          Math.exp(-a * 10.3) *
          (Math.sin(w) +
            0.31 * Math.sin(2.01 * w) * Math.exp(-a * 24) +
            0.14 * Math.sin(0.5 * w));
        if (a > 0.031)
          value += 0.006 * Math.sin(tau * hz * (a - 0.031)) * Math.exp(-a * 14);
      }
    } else {
      const noise =
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1;
      filtered += 0.25 * (noise - filtered);
      if (type === "feed") {
        // Acceleration, roller chatter and the dry high-frequency paper hiss.
        const speed =
          0.57 + 0.43 * smooth(0, 0.044, t) - 0.54 * smooth(0.407, 0.49, t);
        phase += (tau * 194 * speed * (1 + 0.018 * Math.sin(74 * t))) / rate;
        const teeth = (0.5 + 0.5 * Math.sin(phase)) ** 5;
        const pressure = 0.86 + 0.14 * Math.sin(108 * t);
        value =
          smooth(0, 0.009, t) *
          (1 - smooth(0.422, 0.49, t)) *
          pressure *
          (0.021 * Math.sin(phase) +
            0.012 * Math.sin(3 * phase) +
            0.007 * Math.sin(6 * phase) +
            0.035 * filtered +
            (0.012 + 0.046 * teeth) * (noise - filtered));
      } else {
        // Blade strikes and springs back.
        for (const [offset, pitch, amp] of [
          [0, 540, 0.079],
          [0.052, 328, 0.049],
        ]) {
          const a = t - offset;
          if (a < 0) continue;
          value +=
            amp *
            Math.exp(-a * 51) *
            smooth(0, 0.001, a) *
            (0.74 * Math.sin(tau * pitch * a) +
              0.66 * noise +
              0.31 * Math.sin(tau * 1721 * a));
        }
      }
    }
    samples[i] = value * (1 - smooth(seconds - 0.015, seconds, t));
  }
  return samples;
}
const effects = new WeakMap();
function playEffect(context, type) {
  if (!effects.has(context)) effects.set(context, new Map());
  const cached = effects.get(context);
  if (!cached.has(type)) {
    const data = effectSamples(type, context.sampleRate);
    const buffer = context.createBuffer(1, data.length, context.sampleRate);
    buffer.copyToChannel(data, 0);
    cached.set(type, buffer);
  }
  const source = context.createBufferSource();
  source.buffer = cached.get(type);
  source.connect(context.destination);
  source.start();
}
