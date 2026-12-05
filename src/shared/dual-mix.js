// Dual Listening: the pure logic of the two-file player (no DOM, no Web Audio).
// Shared by the player page and the unit tests.
//
// Timeline: one clock t (seconds) for both sources. A source with offset o and speed
// factor k plays its own time s = (t - o) * k. A positive offset makes the source start
// later; a negative one skips its beginning. The global speed r scales the clock.
(() => {
  const SOURCE_DEFAULTS = Object.freeze({
    volume: 1,        // 0..2
    pan: 0,           // -1 (left) .. 1 (right)
    muted: false,
    solo: false,
    stereo: false,    // false: mix the file down to mono before panning
    offset: 0,        // seconds, -3600..3600
    speed: 1,         // per-source speed factor, 0.5..2
    video: true       // show the picture when the file has one
  });

  const DEFAULTS = Object.freeze({
    sources: [
      Object.freeze({ ...SOURCE_DEFAULTS, pan: -1 }),
      Object.freeze({ ...SOURCE_DEFAULTS, pan: 1 })
    ],
    master: 1,          // 0..2
    balance: 0,         // -1..1
    swap: false,
    mono: false,        // the whole output in both ears
    rate: 1,            // global speed 0.25..4
    preservePitch: true,
    loop: false,
    tolerance: 0.15,    // seconds of drift before a hard resync
    layout: 'side',     // side | stacked | a | b | none
    exportRange: 'all'  // all | ab
  });

  const LAYOUTS = ['side', 'stacked', 'a', 'b', 'none'];
  const clamp = (value, min, max, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };

  function normalizeSource(input, fallback) {
    const value = input && typeof input === 'object' ? input : {};
    return {
      volume: clamp(value.volume, 0, 2, fallback.volume),
      pan: clamp(value.pan, -1, 1, fallback.pan),
      muted: value.muted === undefined ? fallback.muted : Boolean(value.muted),
      solo: value.solo === undefined ? fallback.solo : Boolean(value.solo),
      stereo: value.stereo === undefined ? fallback.stereo : Boolean(value.stereo),
      offset: clamp(value.offset, -3600, 3600, fallback.offset),
      speed: clamp(value.speed, 0.5, 2, fallback.speed),
      video: value.video === undefined ? fallback.video : Boolean(value.video)
    };
  }

  // Any stored or user value becomes a complete, valid settings object.
  function normalize(input) {
    const value = input && typeof input === 'object' ? input : {};
    const sources = Array.isArray(value.sources) ? value.sources : [];
    return {
      sources: DEFAULTS.sources.map((fallback, i) => normalizeSource(sources[i], fallback)),
      master: clamp(value.master, 0, 2, DEFAULTS.master),
      balance: clamp(value.balance, -1, 1, DEFAULTS.balance),
      swap: value.swap === undefined ? DEFAULTS.swap : Boolean(value.swap),
      mono: value.mono === undefined ? DEFAULTS.mono : Boolean(value.mono),
      rate: clamp(value.rate, 0.25, 4, DEFAULTS.rate),
      preservePitch: value.preservePitch === undefined ? DEFAULTS.preservePitch : Boolean(value.preservePitch),
      loop: value.loop === undefined ? DEFAULTS.loop : Boolean(value.loop),
      tolerance: clamp(value.tolerance, 0.03, 1, DEFAULTS.tolerance),
      layout: LAYOUTS.includes(value.layout) ? value.layout : DEFAULTS.layout,
      exportRange: value.exportRange === 'ab' ? 'ab' : 'all'
    };
  }

  // Ready-made arrangements. Each returns new settings; files stay loaded.
  const PRESETS = {
    split(settings) {           // A only in the left ear, B only in the right
      return withSources(settings, [{ pan: -1, muted: false, solo: false }, { pan: 1, muted: false, solo: false }], { swap: false, mono: false, balance: 0 });
    },
    together(settings) {        // both sources in both ears
      return withSources(settings, [{ pan: 0, muted: false, solo: false }, { pan: 0, muted: false, solo: false }], { mono: false, balance: 0 });
    },
    mainA(settings) {           // A in front, B quietly in the background
      return withSources(settings, [{ pan: 0, volume: 1, muted: false, solo: false }, { pan: 0, volume: 0.3, muted: false, solo: false }], { mono: false });
    },
    mainB(settings) {
      return withSources(settings, [{ pan: 0, volume: 0.3, muted: false, solo: false }, { pan: 0, volume: 1, muted: false, solo: false }], { mono: false });
    },
    soft(settings) {            // mostly split, a little of each in the other ear
      return withSources(settings, [{ pan: -0.6, muted: false, solo: false }, { pan: 0.6, muted: false, solo: false }], { mono: false });
    }
  };

  function withSources(settings, changes, global = {}) {
    const base = normalize(settings);
    return normalize({ ...base, ...global, sources: base.sources.map((source, i) => ({ ...source, ...changes[i] })) });
  }

  // Equal-power pan: -1 → all left, 0 → both at 0.707, 1 → all right.
  function panGains(pan) {
    const angle = (clamp(pan, -1, 1, 0) + 1) * Math.PI / 4;
    const round = x => Math.abs(x) < 1e-12 ? 0 : x;
    return [round(Math.cos(angle)), round(Math.sin(angle))];
  }

  // Whether a source is heard at all (mute and solo).
  function audible(settings, index) {
    const sources = settings.sources;
    if (sources[index].muted) return false;
    const anySolo = sources.some(source => source.solo);
    return !anySolo || sources[index].solo;
  }

  // The 2×2 matrix that turns a source's stereo input (inL, inR) into its share of the
  // output: [[L←inL, L←inR], [R←inL, R←inR]]. Includes volume, mute/solo, pan or
  // balance, swap, mono output, global balance and master volume. The live graph and
  // the MP3 export use the same numbers, so what you hear is what you get.
  function matrix(input, index) {
    const settings = normalize(input);
    const source = settings.sources[index];
    const volume = audible(settings, index) ? source.volume : 0;
    let rows;
    if (source.stereo) {
      // Keep the file's own stereo; pan acts as a balance control.
      const left = source.pan > 0 ? 1 - source.pan : 1;
      const right = source.pan < 0 ? 1 + source.pan : 1;
      rows = [[volume * left, 0], [0, volume * right]];
    } else {
      const [left, right] = panGains(source.pan);
      rows = [[volume * left / 2, volume * left / 2], [volume * right / 2, volume * right / 2]];
      // A mono file arrives as the same signal in both inputs; (L+R)/2 keeps its level.
    }
    if (settings.swap) rows = [rows[1], rows[0]];
    if (settings.mono) {
      const both = [(rows[0][0] + rows[1][0]) / 2, (rows[0][1] + rows[1][1]) / 2];
      rows = [both.slice(), both.slice()];
    }
    const leftBalance = settings.balance > 0 ? 1 - settings.balance : 1;
    const rightBalance = settings.balance < 0 ? 1 + settings.balance : 1;
    return [
      rows[0].map(x => x * leftBalance * settings.master),
      rows[1].map(x => x * rightBalance * settings.master)
    ];
  }

  // ---------- Timeline ----------
  const sourceTime = (t, source) => (t - source.offset) * source.speed;
  const timelineTime = (s, source) => s / source.speed + source.offset;

  // Length of the shared timeline: until the last loaded source ends.
  function duration(settings, durations) {
    let end = 0;
    durations.forEach((length, i) => {
      if (Number.isFinite(length) && length > 0) end = Math.max(end, timelineTime(length, settings.sources[i]));
    });
    return end;
  }

  // Where one source should be at timeline moment t.
  //   state 'before': has not started yet (waits at 0), 'play': inside, 'after': finished.
  function position(t, source, length) {
    const s = sourceTime(t, source);
    if (s < 0) return { state: 'before', time: 0 };
    if (Number.isFinite(length) && s >= length) return { state: 'after', time: length };
    return { state: 'play', time: s };
  }

  // What to do with an element that plays but drifted from where it should be.
  // Small drifts are pulled in by a slight speed change, large ones by a seek.
  function correction(actual, wanted, tolerance) {
    const drift = actual - wanted;
    if (!Number.isFinite(drift)) return { seek: wanted, nudge: 1 };
    if (Math.abs(drift) > tolerance) return { seek: wanted, nudge: 1 };
    if (Math.abs(drift) < 0.02) return { seek: null, nudge: 1 };
    // Ahead → slow down, behind → speed up; at most ±5 %.
    return { seek: null, nudge: 1 - Math.max(-0.05, Math.min(0.05, drift * 0.5)) };
  }

  // Next clock value after a tick, with looping. a/b: A-B loop points (null when unset).
  function advance(t, elapsed, settings, total, a = null, b = null) {
    let next = t + elapsed * settings.rate;
    if (a !== null && b !== null && b > a && t < b && next >= b) return { t: a, wrapped: true, ended: false };
    if (total > 0 && next >= total) {
      if (settings.loop) return { t: 0, wrapped: true, ended: false };
      return { t: total, wrapped: false, ended: true };
    }
    if (next < 0) next = 0;
    return { t: next, wrapped: false, ended: false };
  }

  // ---------- Text ----------
  function formatTime(seconds, { tenths = false } = {}) {
    if (!Number.isFinite(seconds)) return '--:--';
    const sign = seconds < 0 ? '−' : '';
    let rest = Math.abs(seconds);
    const whole = tenths ? Math.floor(rest * 10 + 1e-6) / 10 : Math.floor(rest + 1e-6);
    const h = Math.floor(whole / 3600);
    const m = Math.floor(whole % 3600 / 60);
    const s = whole % 60;
    const sec = tenths ? s.toFixed(1).padStart(4, '0') : String(Math.floor(s)).padStart(2, '0');
    return sign + (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + sec;
  }

  // "1:02:03.5", "2:03", "45.2", "-1.5", "+0:03" → seconds; null when it is not a time.
  function parseTime(text) {
    const value = String(text ?? '').trim().replace('−', '-').replace(',', '.');
    const match = /^([+-])?(?:(\d+):)?(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(value);
    if (!match) return null;
    const [, sign, first, second, last] = match;
    const parts = [first, second].filter(part => part !== undefined).map(Number);
    let seconds = Number(last);
    if (parts.length === 2) seconds += parts[0] * 3600 + parts[1] * 60;
    else if (parts.length === 1) seconds += parts[0] * 60;
    if (parts.length && Number(last) >= 60) return null;
    return sign === '-' ? -seconds : seconds;
  }

  // A file name or URL shown without folders and query strings.
  function displayName(nameOrUrl) {
    const text = String(nameOrUrl ?? '');
    if (!/^[a-z][a-z0-9+.-]+:\/\//i.test(text)) return text.split(/[\\/]/).pop();
    try {
      const url = new URL(text);
      const last = url.pathname.split('/').filter(Boolean).pop();
      return decodeURIComponent(last || url.hostname);
    } catch {
      return text.split(/[\\/]/).pop();
    }
  }

  // Keyboard shortcuts of the player. Returns an action name or null.
  function shortcut(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return null;
    const keys = {
      ' ': 'toggle', k: 'toggle', K: 'toggle',
      ArrowLeft: event.shiftKey ? 'back-long' : 'back', ArrowRight: event.shiftKey ? 'forward-long' : 'forward',
      j: 'back-long', J: 'back-long', l: 'forward-long', L: 'forward-long',
      s: 'swap', S: 'swap', m: 'mono', M: 'mono',
      '[': 'slower', ']': 'faster', '=': 'normal-speed',
      a: 'mark-a', A: 'mark-a', b: 'mark-b', B: 'mark-b', c: 'clear-ab', C: 'clear-ab',
      1: 'solo-1', 2: 'solo-2', Home: 'start', End: 'end'
    };
    return Object.hasOwn(keys, event.key) ? keys[event.key] : null;
  }

  const SPEEDS = [0.25, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.2, 1.25, 1.3, 1.5, 1.75, 2, 2.5, 3, 4];
  function stepSpeed(rate, direction) {
    if (direction > 0) return SPEEDS.find(speed => speed > rate + 1e-9) ?? SPEEDS.at(-1);
    return [...SPEEDS].reverse().find(speed => speed < rate - 1e-9) ?? SPEEDS[0];
  }

  globalThis.dualListeningMix = {
    DEFAULTS, SOURCE_DEFAULTS, LAYOUTS, PRESETS, SPEEDS, normalize, panGains, audible, matrix,
    sourceTime, timelineTime, duration, position, correction, advance,
    formatTime, parseTime, displayName, shortcut, stepSpeed
  };
})();
