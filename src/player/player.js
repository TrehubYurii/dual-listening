// Dual Listening: the two-file player page.
// Two media elements share one clock (see shared/dual-mix.js). Each element goes
// through Web Audio: its stereo is split and remixed into the output by a 2×2 gain
// matrix, so volume, position, mute/solo, swap, mono, balance and master volume
// are all just numbers in that matrix.
(() => {
  const mix = globalThis.dualListeningMix;
  const T = globalThis.dualListeningText;
  const api = globalThis.chrome;
  const lang = T.language([api?.i18n?.getUILanguage?.(), ...(navigator.languages || [])]);
  const t = (key, ...args) => T.text(lang, key, ...args);
  const $ = selector => document.querySelector(selector);
  const STORAGE_KEY = 'dualPlayer';
  const SAMPLE_RATE = 44100;
  const KBPS = 192;
  const FRAME = 1152;

  let settings = mix.normalize({});
  const state = { playing: false, t: 0, last: 0, a: null, b: null, total: 0, exporting: false, dragging: false };
  const sources = [$('#mediaA'), $('#mediaB')].map((el, index) => ({
    index, el, name: '', file: null, url: null, objectUrl: null, duration: NaN, hasVideo: false, ui: {}
  }));
  let audio = null;

  const loaded = source => Boolean(source.file || source.url);
  const fmt = value => mix.formatTime(value);
  const percent = value => Math.round(value * 100) + ' %';
  const panText = value => Math.abs(value) < 0.005 ? t('center') : (value < 0 ? t('left') : t('right')) + ' ' + Math.round(Math.abs(value) * 100);

  // ---------- Text ----------
  function translate(root = document) {
    for (const node of root.querySelectorAll('[data-t]')) node.textContent = t(node.dataset.t);
    for (const node of root.querySelectorAll('[data-t-title]')) node.title = t(node.dataset.tTitle);
    for (const node of root.querySelectorAll('[data-t-label]')) node.setAttribute('aria-label', t(node.dataset.tLabel));
    for (const node of root.querySelectorAll('[data-t-placeholder]')) node.placeholder = t(node.dataset.tPlaceholder);
  }

  let messageTimer;
  function showMessage(text) {
    const box = $('#message');
    box.textContent = text;
    box.hidden = false;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => { box.hidden = true; }, 10000);
  }

  // ---------- Audio graph ----------
  function ensureAudio() {
    if (audio) return audio;
    const ctx = new AudioContext();
    const merger = ctx.createChannelMerger(2);
    const outSplit = ctx.createChannelSplitter(2);
    const meters = [ctx.createAnalyser(), ctx.createAnalyser()];
    merger.connect(ctx.destination);
    merger.connect(outSplit);
    meters.forEach((meter, channel) => { meter.fftSize = 1024; outSplit.connect(meter, channel); });
    const nodes = sources.map(source => {
      const input = ctx.createMediaElementSource(source.el);
      // Explicit stereo: a mono file arrives as the same signal on both inputs.
      const up = ctx.createGain();
      up.channelCount = 2;
      up.channelCountMode = 'explicit';
      up.channelInterpretation = 'speakers';
      input.connect(up);
      const split = ctx.createChannelSplitter(2);
      up.connect(split);
      const level = ctx.createAnalyser();
      level.fftSize = 1024;
      up.connect(level);
      const gains = [0, 1].map(out => [0, 1].map(inp => {
        const gain = ctx.createGain();
        gain.gain.value = 0;
        split.connect(gain, inp);
        gain.connect(merger, 0, out);
        return gain;
      }));
      return { input, up, split, level, gains };
    });
    audio = { ctx, merger, meters, nodes };
    applyMix(true);
    requestAnimationFrame(drawMeters);
    return audio;
  }

  function applyMix(immediate = false) {
    if (!audio) return;
    sources.forEach((source, i) => {
      const matrix = mix.matrix(settings, i);
      audio.nodes[i].gains.forEach((row, out) => row.forEach((gain, inp) => {
        if (immediate) gain.gain.value = matrix[out][inp];
        else gain.gain.setTargetAtTime(matrix[out][inp], audio.ctx.currentTime, 0.015);
      }));
    });
  }

  const peaks = new Map();
  function peak(analyser, meter) {
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    let max = 0;
    for (const value of data) max = Math.max(max, Math.abs(value));
    const previous = peaks.get(meter) ?? 0;
    const shown = Math.max(max, previous * 0.9);
    peaks.set(meter, shown);
    meter.value = Math.min(1, shown);
  }
  function drawMeters() {
    if (!audio) return;
    peak(audio.meters[0], $('#meterL'));
    peak(audio.meters[1], $('#meterR'));
    sources.forEach((source, i) => peak(audio.nodes[i].level, source.ui.level));
    requestAnimationFrame(drawMeters);
  }

  // ---------- Sources ----------
  function setSource(index, { file = null, url = null }) {
    const source = sources[index];
    if (source.objectUrl) URL.revokeObjectURL(source.objectUrl);
    source.file = file;
    source.url = url;
    source.name = file ? file.name : mix.displayName(url);
    source.duration = NaN;
    source.hasVideo = false;
    source.objectUrl = file ? URL.createObjectURL(file) : null;
    // Sound from another site reaches Web Audio only with CORS.
    if (url) source.el.crossOrigin = 'anonymous';
    else source.el.removeAttribute('crossorigin');
    source.el.src = source.objectUrl || url;
    source.el.load();
    renderSource(index);
    updateTotal();
    renderLayout();
  }

  function removeSource(index) {
    const source = sources[index];
    source.el.pause();
    source.el.removeAttribute('src');
    source.el.load();
    if (source.objectUrl) URL.revokeObjectURL(source.objectUrl);
    Object.assign(source, { name: '', file: null, url: null, objectUrl: null, duration: NaN, hasVideo: false });
    source.ui.file.value = '';
    renderSource(index);
    updateTotal();
    renderLayout();
    if (!sources.some(loaded)) pause();
  }

  function updateTotal() {
    state.total = mix.duration(settings, sources.map(source => loaded(source) ? source.duration : NaN));
    if (state.t > state.total && state.total > 0) state.t = state.total;
    $('#seek').max = String(state.total);
    $('#total').textContent = fmt(state.total);
  }

  function watch(source) {
    const { el, index } = source;
    el.addEventListener('loadedmetadata', () => {
      source.duration = el.duration;
      source.hasVideo = el.videoWidth > 0;
      renderSource(index);
      updateTotal();
      renderLayout();
      sync(true);
    });
    el.addEventListener('durationchange', () => {
      if (Number.isFinite(el.duration)) { source.duration = el.duration; updateTotal(); renderSource(index); }
    });
    el.addEventListener('error', () => {
      if (!loaded(source)) return;
      showMessage(t(source.url ? 'errorNetwork' : 'errorDecode', source.name));
    });
  }

  // ---------- Clock and synchronisation ----------
  const now = () => performance.now() / 1000;

  function sync(force = false) {
    sources.forEach((source, i) => {
      if (!loaded(source) || !Number.isFinite(source.duration)) return;
      const conf = settings.sources[i];
      const el = source.el;
      const position = mix.position(state.t, conf, source.duration);
      const base = settings.rate * conf.speed;
      if ('preservesPitch' in el) el.preservesPitch = settings.preservePitch;
      if (!state.playing || position.state !== 'play') {
        if (!el.paused) el.pause();
        if (!el.seeking && Math.abs(el.currentTime - position.time) > 0.05) el.currentTime = position.time;
        if (el.playbackRate !== base) el.playbackRate = base;
        return;
      }
      if (el.paused) {
        if (!el.seeking && Math.abs(el.currentTime - position.time) > 0.05) el.currentTime = position.time;
        el.playbackRate = base;
        el.play().catch(error => { if (error.name !== 'AbortError') showMessage(t('errorPlay', error.message)); });
        return;
      }
      if (el.seeking) return;
      if (force) {
        el.currentTime = position.time;
        el.playbackRate = base;
        return;
      }
      const fix = mix.correction(el.currentTime, position.time, settings.tolerance);
      if (fix.seek !== null) el.currentTime = fix.seek;
      const rate = base * fix.nudge;
      if (Math.abs(el.playbackRate - rate) > 1e-3) el.playbackRate = rate;
    });
  }

  function buffering() {
    return sources.some((source, i) => loaded(source) && Number.isFinite(source.duration) &&
      mix.position(state.t, settings.sources[i], source.duration).state === 'play' &&
      !source.el.paused && (source.el.readyState < 3 || source.el.seeking));
  }

  function tick() {
    const moment = now();
    const elapsed = Math.min(0.5, moment - state.last);
    state.last = moment;
    let force = false;
    if (state.playing) {
      const waiting = buffering();
      if (!waiting) {
        const next = mix.advance(state.t, elapsed, settings, state.total, state.a, state.b);
        state.t = next.t;
        force = next.wrapped;
        if (next.ended) pause();
      }
      $('#status').textContent = waiting ? t('waiting') : '';
    }
    sync(force);
    renderTime();
  }

  function play() {
    if (!sources.some(loaded) || state.total <= 0) { showMessage(t('noFile')); return; }
    const { ctx } = ensureAudio();
    if (ctx.state !== 'running') ctx.resume();
    if (state.t >= state.total) state.t = 0;
    state.playing = true;
    state.last = now();
    sync(true);
    renderPlay();
  }
  function pause() {
    state.playing = false;
    sync();
    renderPlay();
  }
  const toggle = () => state.playing ? pause() : play();
  function seekTo(value) {
    state.t = Math.max(0, Math.min(state.total || 0, Number(value) || 0));
    state.last = now();
    sync(true);
    renderTime();
  }

  // ---------- Settings ----------
  // Sliders change many times a second, so writes wait a moment; a pending write is
  // done at once when the page goes away, or the last change would be lost.
  let saveTimer = null;
  function flush() {
    if (saveTimer === null) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    api?.storage?.local.set({ [STORAGE_KEY]: settings });
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 250);
  }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  function update(changes, { timeline = false } = {}) {
    settings = mix.normalize({ ...settings, ...changes });
    applyMix();
    if (timeline) updateTotal();
    sync(timeline);
    renderSettings();
    save();
  }
  function updateSource(index, changes, options) {
    update({ sources: settings.sources.map((source, i) => i === index ? { ...source, ...changes } : source) }, options);
  }

  // ---------- Rendering ----------
  function renderPlay() {
    const button = $('#play');
    button.textContent = state.playing ? '❚❚' : '▶';
    button.title = t(state.playing ? 'pause' : 'play');
    button.setAttribute('aria-label', button.title);
  }

  function renderTime() {
    $('#current').textContent = fmt(state.t);
    if (!state.dragging) $('#seek').value = String(state.t);
  }

  function renderAB() {
    const parts = [];
    if (state.a !== null) parts.push('A ' + fmt(state.a));
    if (state.b !== null) parts.push('B ' + fmt(state.b));
    $('#abInfo').textContent = parts.length ? parts.join(' – ') + (state.a !== null && state.b !== null && state.b > state.a ? ' · ' + t('abLoop') : '') : '';
  }

  function renderSource(index) {
    const source = sources[index];
    const { ui } = source;
    ui.name.textContent = source.name || t('noFile');
    ui.duration.textContent = Number.isFinite(source.duration) ? fmt(source.duration) : '';
    ui.remove.hidden = !loaded(source);
  }

  function renderLayout() {
    const stage = $('#stage');
    const visible = sources.map((source, i) => loaded(source) && source.hasVideo && settings.sources[i].video &&
      !(settings.layout === 'a' && i === 1) && !(settings.layout === 'b' && i === 0));
    sources.forEach((source, i) => source.el.closest('.screen').classList.toggle('hidden', !visible[i]));
    stage.className = 'stage ' + settings.layout + (visible.some(Boolean) ? '' : ' empty') +
      (visible.filter(Boolean).length === 1 ? ' one' : '');
  }

  function setInput(input, value) {
    if (document.activeElement !== input) input.value = String(value);
  }

  function renderSettings() {
    setInput($('#master'), settings.master);
    $('#masterOut').textContent = percent(settings.master);
    setInput($('#balance'), settings.balance);
    $('#balanceOut').textContent = panText(settings.balance);
    $('#rate').value = String(settings.rate);
    if ($('#rate').value !== String(settings.rate)) {
      const option = new Option(settings.rate + '×', String(settings.rate));
      $('#rate').add(option);
      $('#rate').value = String(settings.rate);
    }
    $('#preservePitch').checked = settings.preservePitch;
    $('#swap').checked = settings.swap;
    $('#mono').checked = settings.mono;
    $('#loop').checked = settings.loop;
    $('#layout').value = settings.layout;
    setInput($('#tolerance'), settings.tolerance);
    $('#toleranceOut').textContent = Math.round(settings.tolerance * 1000) + ' ms';
    for (const radio of document.querySelectorAll('input[name="exportRange"]')) radio.checked = radio.value === settings.exportRange;
    settings.sources.forEach((conf, i) => {
      const { ui } = sources[i];
      setInput(ui.volume, conf.volume);
      ui.volumeOut.textContent = percent(conf.volume);
      setInput(ui.pan, conf.pan);
      ui.panOut.textContent = panText(conf.pan);
      ui.mute.checked = conf.muted;
      ui.solo.checked = conf.solo;
      ui.stereo.checked = conf.stereo;
      ui.video.checked = conf.video;
      setInput(ui.offset, mix.formatTime(conf.offset, { tenths: true }).replace('−', '-'));
      setInput(ui.speed, conf.speed);
      ui.speedOut.textContent = conf.speed.toFixed(2) + '×';
    });
    renderLayout();
  }

  // ---------- Controls ----------
  function buildSourceCard(index) {
    const card = document.querySelectorAll('.source')[index];
    card.append($('#sourceTemplate').content.cloneNode(true));
    translate(card);
    card.querySelector('.letter').textContent = 'AB'[index];
    card.setAttribute('aria-label', t(index ? 'sourceB' : 'sourceA'));
    const ui = {
      name: card.querySelector('.name'), duration: card.querySelector('.duration'), remove: card.querySelector('.remove'),
      file: card.querySelector('input[type=file]'), url: card.querySelector('input[type=url]'), level: card.querySelector('.level'),
      volume: card.querySelector('.volume'), volumeOut: card.querySelector('.volumeOut'),
      pan: card.querySelector('.pan'), panOut: card.querySelector('.panOut'),
      mute: card.querySelector('.muted-box'), solo: card.querySelector('.solo'), stereo: card.querySelector('.stereo'),
      video: card.querySelector('.video'), offset: card.querySelector('.offsetText'),
      speed: card.querySelector('.speedFactor'), speedOut: card.querySelector('.speedOut')
    };
    sources[index].ui = ui;
    ui.file.addEventListener('change', () => { if (ui.file.files[0]) setSource(index, { file: ui.file.files[0] }); });
    card.querySelector('.url').addEventListener('submit', event => {
      event.preventDefault();
      const value = ui.url.value.trim();
      if (/^(https?|blob|data):/i.test(value)) setSource(index, { url: value });
    });
    ui.remove.addEventListener('click', () => removeSource(index));
    ui.volume.addEventListener('input', () => updateSource(index, { volume: Number(ui.volume.value) }));
    ui.pan.addEventListener('input', () => updateSource(index, { pan: Number(ui.pan.value) }));
    card.querySelector('.panLeft').addEventListener('click', () => updateSource(index, { pan: -1 }));
    card.querySelector('.panCenter').addEventListener('click', () => updateSource(index, { pan: 0 }));
    card.querySelector('.panRight').addEventListener('click', () => updateSource(index, { pan: 1 }));
    ui.mute.addEventListener('change', () => updateSource(index, { muted: ui.mute.checked }));
    ui.solo.addEventListener('change', () => updateSource(index, { solo: ui.solo.checked }));
    ui.stereo.addEventListener('change', () => updateSource(index, { stereo: ui.stereo.checked }));
    ui.video.addEventListener('change', () => updateSource(index, { video: ui.video.checked }));
    ui.speed.addEventListener('input', () => updateSource(index, { speed: Number(ui.speed.value) }, { timeline: true }));
    ui.offset.addEventListener('change', () => {
      const value = mix.parseTime(ui.offset.value);
      if (value !== null) updateSource(index, { offset: value }, { timeline: true });
      ui.offset.blur();
      renderSettings();
    });
    for (const button of card.querySelectorAll('[data-step]')) {
      button.addEventListener('click', () => {
        const offset = Math.round((settings.sources[index].offset + Number(button.dataset.step)) * 100) / 100;
        updateSource(index, { offset }, { timeline: true });
      });
    }
    const drop = card.querySelector('.drop');
    drop.addEventListener('dragover', event => { event.preventDefault(); event.stopPropagation(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop.addEventListener('drop', event => {
      event.preventDefault();
      event.stopPropagation();
      drop.classList.remove('over');
      const file = event.dataTransfer?.files?.[0];
      if (file) setSource(index, { file });
    });
    watch(sources[index]);
  }

  function markA() { state.a = state.t; if (state.b !== null && state.b <= state.a) state.b = null; renderAB(); }
  function markB() { if (state.t > (state.a ?? -1)) state.b = state.t; renderAB(); }
  function clearAB() { state.a = state.b = null; renderAB(); }
  function stepRate(direction) { update({ rate: mix.stepSpeed(settings.rate, direction) }); }
  function solo(index) {
    const on = !settings.sources[index].solo;
    update({ sources: settings.sources.map((source, i) => ({ ...source, solo: i === index ? on : false })) });
  }

  const actions = {
    toggle, back: () => seekTo(state.t - 5), forward: () => seekTo(state.t + 5),
    'back-long': () => seekTo(state.t - 30), 'forward-long': () => seekTo(state.t + 30),
    swap: () => update({ swap: !settings.swap }), mono: () => update({ mono: !settings.mono }),
    slower: () => stepRate(-1), faster: () => stepRate(1), 'normal-speed': () => update({ rate: 1 }),
    'mark-a': markA, 'mark-b': markB, 'clear-ab': clearAB, 'solo-1': () => solo(0), 'solo-2': () => solo(1),
    start: () => seekTo(0), end: () => seekTo(state.total)
  };

  function bindControls() {
    for (const speed of mix.SPEEDS) $('#rate').add(new Option(speed + '×', String(speed)));
    $('#play').addEventListener('click', toggle);
    $('#stop').addEventListener('click', () => { pause(); seekTo(0); });
    $('#back').addEventListener('click', actions.back);
    $('#forward').addEventListener('click', actions.forward);
    $('#backLong').addEventListener('click', actions['back-long']);
    $('#forwardLong').addEventListener('click', actions['forward-long']);
    const seek = $('#seek');
    seek.addEventListener('pointerdown', () => { state.dragging = true; });
    seek.addEventListener('pointerup', () => { state.dragging = false; });
    seek.addEventListener('input', () => seekTo(seek.value));
    seek.addEventListener('change', () => { state.dragging = false; seekTo(seek.value); });
    $('#loop').addEventListener('change', () => update({ loop: $('#loop').checked }));
    $('#markA').addEventListener('click', markA);
    $('#markB').addEventListener('click', markB);
    $('#clearAB').addEventListener('click', clearAB);
    $('#master').addEventListener('input', () => update({ master: Number($('#master').value) }));
    $('#balance').addEventListener('input', () => update({ balance: Number($('#balance').value) }));
    $('#rate').addEventListener('change', () => update({ rate: Number($('#rate').value) }));
    $('#slower').addEventListener('click', actions.slower);
    $('#faster').addEventListener('click', actions.faster);
    $('#normalSpeed').addEventListener('click', actions['normal-speed']);
    $('#preservePitch').addEventListener('change', () => update({ preservePitch: $('#preservePitch').checked }));
    $('#swap').addEventListener('change', () => update({ swap: $('#swap').checked }));
    $('#mono').addEventListener('change', () => update({ mono: $('#mono').checked }));
    $('#layout').addEventListener('change', () => update({ layout: $('#layout').value }));
    $('#tolerance').addEventListener('input', () => update({ tolerance: Number($('#tolerance').value) }));
    $('#fullscreen').addEventListener('click', () => $('#stage').requestFullscreen?.().catch(() => {}));
    for (const button of document.querySelectorAll('[data-preset]')) {
      button.addEventListener('click', () => update(mix.PRESETS[button.dataset.preset](settings)));
    }
    $('#reset').addEventListener('click', () => update(mix.normalize({}), { timeline: true }));
    for (const radio of document.querySelectorAll('input[name="exportRange"]')) {
      radio.addEventListener('change', () => update({ exportRange: radio.value }));
    }
    $('#export').addEventListener('click', exportMp3);
    $('#message').addEventListener('click', () => { $('#message').hidden = true; });
    document.addEventListener('keydown', event => {
      const target = event.target;
      if (target.closest?.('input:not([type=checkbox]):not([type=radio]):not([type=button]), select, textarea')) return;
      const action = mix.shortcut(event);
      if (!action) return;
      event.preventDefault();
      actions[action]();
    });
    // Dropping files outside the cards: the first goes to A (or the empty source), the second to B.
    document.addEventListener('dragover', event => event.preventDefault());
    document.addEventListener('drop', event => {
      event.preventDefault();
      const files = [...(event.dataTransfer?.files || [])];
      if (files.length >= 2) { setSource(0, { file: files[0] }); setSource(1, { file: files[1] }); }
      else if (files.length === 1) setSource(loaded(sources[0]) && !loaded(sources[1]) ? 1 : 0, { file: files[0] });
    });
  }

  // ---------- MP3 export ----------
  function toInt16(data, from, count) {
    const out = new Int16Array(count);
    for (let i = 0; i < count; i++) {
      const value = Math.max(-1, Math.min(1, data[from + i] || 0));
      out[i] = value < 0 ? value * 32768 : value * 32767;
    }
    return out;
  }

  async function readSource(source) {
    if (source.file) return source.file.arrayBuffer();
    const response = await fetch(source.url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.arrayBuffer();
  }

  // Renders the mix offline with the same matrix as the live graph.
  async function renderMix(buffers, start, end) {
    const seconds = Math.max(0.1, (end - start) / settings.rate);
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * SAMPLE_RATE), SAMPLE_RATE);
    const merger = ctx.createChannelMerger(2);
    merger.connect(ctx.destination);
    buffers.forEach((buffer, i) => {
      if (!buffer) return;
      const conf = settings.sources[i];
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.playbackRate.value = settings.rate * conf.speed;
      const from = mix.sourceTime(start, conf);
      const when = from < 0 ? -from / conf.speed / settings.rate : 0;
      const offset = Math.max(0, from);
      if (offset >= buffer.duration) return;
      const up = ctx.createGain();
      up.channelCount = 2;
      up.channelCountMode = 'explicit';
      up.channelInterpretation = 'speakers';
      const split = ctx.createChannelSplitter(2);
      node.connect(up);
      up.connect(split);
      const matrix = mix.matrix(settings, i);
      [0, 1].forEach(out => [0, 1].forEach(inp => {
        const gain = ctx.createGain();
        gain.gain.value = matrix[out][inp];
        split.connect(gain, inp);
        gain.connect(merger, 0, out);
      }));
      node.start(when, offset);
    });
    return ctx.startRendering();
  }

  async function encode(buffer, progress) {
    if (!globalThis.lamejs?.Mp3Encoder) throw new Error('MP3 encoder is unavailable.');
    const lame = new globalThis.lamejs.Mp3Encoder(2, SAMPLE_RATE, KBPS);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    const chunks = [];
    for (let i = 0, frames = 0; i < left.length; i += FRAME, frames++) {
      const count = Math.min(FRAME, left.length - i);
      const data = lame.encodeBuffer(toInt16(left, i, count), toInt16(right, i, count));
      if (data.length) chunks.push(new Uint8Array(data));
      if (frames % 200 === 0) {
        progress(i / left.length);
        await new Promise(resolve => setTimeout(resolve));
      }
    }
    const tail = lame.flush();
    if (tail.length) chunks.push(new Uint8Array(tail));
    return new Blob(chunks, { type: 'audio/mpeg' });
  }

  function fileName() {
    const stem = name => name.replace(/\.[^.]+$/, '');
    const names = sources.filter(loaded).map(source => stem(source.name));
    // eslint-disable-next-line no-control-regex -- control characters are not allowed in file names
    const base = names.join(' + ').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
    return (base || 'Dual Listening') + '.mp3';
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function exportMp3() {
    const status = $('#exportStatus');
    if (state.exporting) return;
    if (!sources.some(loaded)) { status.textContent = t('exportNeedsFiles'); return; }
    const ab = settings.exportRange === 'ab';
    if (ab && (state.a === null || state.b === null || state.b <= state.a)) { status.textContent = t('exportNeedsAB'); return; }
    const [start, end] = ab ? [state.a, state.b] : [0, state.total];
    const progress = $('#exportProgress');
    const show = fraction => {
      progress.value = fraction;
      status.textContent = t('exporting', Math.round(fraction * 100));
    };
    state.exporting = true;
    $('#export').disabled = true;
    progress.hidden = false;
    show(0);
    try {
      const decoder = new OfflineAudioContext(2, 1, SAMPLE_RATE);
      const buffers = [];
      for (const source of sources) {
        buffers.push(loaded(source) ? await decoder.decodeAudioData(await readSource(source)) : null);
        show(0.05 + 0.05 * buffers.length);
      }
      const rendered = await renderMix(buffers, start, end);
      show(0.2);
      const blob = await encode(rendered, fraction => show(0.2 + 0.8 * fraction));
      const name = fileName();
      saveBlob(blob, name);
      show(1);
      status.textContent = t('exportDone', name);
      return blob;
    } catch (error) {
      status.textContent = t('exportFailed', error?.message || String(error));
    } finally {
      state.exporting = false;
      $('#export').disabled = false;
      progress.hidden = true;
    }
  }

  // ---------- Start ----------
  async function start() {
    document.documentElement.lang = lang;
    translate();
    document.title = t('appName') + ' · ' + t('title');
    buildSourceCard(0);
    buildSourceCard(1);
    bindControls();
    try {
      const stored = await api?.storage?.local.get(STORAGE_KEY);
      if (stored?.[STORAGE_KEY]) settings = mix.normalize(stored[STORAGE_KEY]);
    } catch {}
    renderSettings();
    renderSource(0);
    renderSource(1);
    renderPlay();
    renderAB();
    updateTotal();
    state.last = now();
    setInterval(tick, 50);
    document.body.dataset.ready = 'true';
  }

  // For the end-to-end tests and the console.
  globalThis.dualListeningPlayer = {
    get state() { return { ...state }; },
    get settings() { return structuredClone(settings); },
    sources: () => sources.map(source => ({ name: source.name, duration: source.duration, hasVideo: source.hasVideo,
      time: source.el.currentTime, paused: source.el.paused, rate: source.el.playbackRate })),
    gains: () => audio ? audio.nodes.map(node => node.gains.map(row => row.map(gain => gain.gain.value))) : null,
    setSource, play, pause, seekTo, update, exportMp3, renderMix
  };

  start();
})();
