// In-browser MP3 export: no native module or external tools.
// Captures the stereo mix while the video plays and encodes it to MP3.
// Subtitles go into an ID3 SYLT frame and a separate SRT file.
(() => {
  const RATE = 44100;
  const KBPS = 160;
  const FRAME = 1152;

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  const fileStem = (title, id) =>
    // eslint-disable-next-line no-control-regex -- control characters are not allowed in file names
    ((title || 'YouTube').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100) || 'YouTube') +
    (id ? ' [' + id + ']' : '');

  // ---------- Subtitles ----------
  function normalize(cues) {
    return (Array.isArray(cues) ? cues : [])
      .filter(cue => cue && Number.isFinite(cue.start) && Number.isFinite(cue.end) && cue.end > cue.start &&
        typeof cue.text === 'string' && cue.text.trim())
      .map(cue => [Math.max(0, Math.round(cue.start)), Math.round(cue.end), cue.text.trim()])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  // ---------- Pairing the two languages ----------
  // A translation splits speech into cues at other points than the original, and
  // subtitles read from the panel appear late. Pairing cues by time therefore puts
  // a sentence next to its neighbour's translation. Instead both tracks are cut into
  // sentences and the two sentence lists are aligned in order (dynamic programming,
  // as in Gale–Church): a pair is cheap when the lengths fit the overall length
  // ratio, the numbers agree and the times are close (a lag of several seconds is
  // allowed). Each aligned pair becomes one entry, timed by the first language.
  const SENTENCE_END = /[.!?…。！？]["'»”’)\]]*$/;

  function clean(cues) {
    return normalize(cues).map(([start, end, text], i, list) => {
      const next = list[i + 1]?.[0];
      return { start, end: next !== undefined && next < end ? Math.max(next, start + 1) : end, text };
    });
  }

  // Words with the time they were shown; text repeated by rolling captions is dropped.
  function wordsOf(track) {
    const words = [];
    for (const cue of track) {
      let list = cue.text.split(/\s+/).filter(Boolean);
      for (let n = Math.min(list.length, words.length, 60); n >= 1; n--) {
        if (n < 2 && n !== list.length) break;
        let same = true;
        for (let i = 0; i < n && same; i++) same = words[words.length - n + i].w === list[i];
        if (same) { list = list.slice(n); break; }
      }
      const total = list.reduce((sum, word) => sum + word.length + 1, 0) || 1;
      let offset = 0;
      list.forEach((word, i) => {
        const time = cue.start + (cue.end - cue.start) * offset / total;
        offset += word.length + 1;
        const end = i + 1 < list.length ? cue.start + (cue.end - cue.start) * offset / total : cue.end;
        if (/^[.,!?;:…"'»”’)\]]+$/.test(word) && words.length) {
          // A lone mark ("." on its own line) belongs to the previous word.
          const last = words[words.length - 1];
          if (!/[.!?…,;:]$/.test(last.w)) last.w += word;
          last.end = Math.max(last.end, end);
          last.cueEnd = i + 1 === list.length;
        } else {
          words.push({ w: word, start: time, end, cueEnd: i + 1 === list.length });
        }
      });
    }
    return words;
  }

  // Sentences (or whole cues when the text has almost no punctuation).
  function unitsOf(track) {
    const words = wordsOf(track);
    const ends = words.filter(word => SENTENCE_END.test(word.w)).length;
    const punctuated = ends >= Math.max(1, words.length / 40);
    const units = [];
    let current = [];
    words.forEach((word, i) => {
      current.push(word);
      const next = words[i + 1];
      const gap = next ? next.start - word.end : 0;
      if (!next || (punctuated ? SENTENCE_END.test(word.w) || gap > 5000 : word.cueEnd)) {
        const text = current.map(item => item.w).join(' ');
        units.push({
          start: Math.round(current[0].start),
          end: Math.round(current[current.length - 1].end),
          text,
          length: text.replace(/\s+/g, '').length || 1,
          digits: (text.match(/\d+/g) || []).join(' ')
        });
        current = [];
      }
    });
    return units;
  }

  function erfc(x) {
    const t = 1 / (1 + 0.5 * x);
    return t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  }

  // Moves: [sentences of a, sentences of b, prior cost].
  const MOVES = [[1, 1, 0.12], [1, 0, 5.3], [0, 1, 5.3], [2, 1, 3.1], [1, 2, 3.1], [2, 2, 4.6], [3, 1, 5.5], [1, 3, 5.5]];

  function align(a, b) {
    const n = a.length;
    const m = b.length;
    // Length ratio over the time both tracks cover.
    const from = Math.max(a[0].start, b[0].start) - 5000;
    const to = Math.min(a[n - 1].end, b[m - 1].end) + 5000;
    const sum = list => list.filter(unit => unit.start >= from && unit.start <= to).reduce((s, unit) => s + unit.length, 0);
    const ratio = Math.min(4, Math.max(0.25, (sum(b) || 1) / (sum(a) || 1)));
    const prefix = list => list.reduce((out, unit) => { out.push(out[out.length - 1] + unit.length); return out; }, [0]);
    const lengthA = prefix(a);
    const lengthB = prefix(b);
    const width = m + 1;
    const cost = new Float32Array((n + 1) * width).fill(Infinity);
    const back = new Uint8Array((n + 1) * width);
    cost[0] = 0;
    const digitsOf = (list, from, to) => list.slice(from, to).map(unit => unit.digits).filter(Boolean).join(' ');
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= m; j++) {
        if (!i && !j) continue;
        let best = Infinity;
        let move = 0;
        for (let k = 0; k < MOVES.length; k++) {
          const [da, db, prior] = MOVES[k];
          if (da > i || db > j) continue;
          const before = cost[(i - da) * width + j - db];
          if (before === Infinity) continue;
          let value = before + prior;
          if (da && db) {
            const la = lengthA[i] - lengthA[i - da];
            const lb = lengthB[j] - lengthB[j - db];
            const mean = (la + lb / ratio) / 2;
            const delta = Math.abs(lb - la * ratio) / Math.sqrt(Math.max(1, mean) * 6.8 * ratio);
            value += -Math.log(Math.max(1e-12, erfc(delta / Math.SQRT2)));
            // Panel text and dubbed subtitles lag behind; anything far outside a few seconds is unlikely.
            const lag = b[j - db].start - a[i - da].start;
            value += Math.abs(lag) / 8000 + (lag < -2500 ? (-2500 - lag) / 500 : lag > 9000 ? (lag - 9000) / 1000 : 0);
            if (value >= best) continue;
            const da0 = a[i - 1].digits || (da > 1 && a[i - 2].digits) || (da > 2 && a[i - 3].digits);
            const db0 = b[j - 1].digits || (db > 1 && b[j - 2].digits) || (db > 2 && b[j - 3].digits);
            if (da0 || db0) {
              const x = digitsOf(a, i - da, i).split(' ').filter(Boolean).sort();
              const y = digitsOf(b, j - db, j).split(' ').filter(Boolean).sort();
              let same = 0;
              for (let p = 0, q = 0; p < x.length && q < y.length;) {
                if (x[p] === y[q]) { same++; p++; q++; } else if (x[p] < y[q]) p++; else q++;
              }
              value += Math.min(4, (x.length + y.length - 2 * same) * 1.5) - same * 0.5;
            }
          }
          if (value < best) { best = value; move = k; }
        }
        cost[i * width + j] = best;
        back[i * width + j] = move;
      }
    }
    const pairs = [];
    for (let i = n, j = m; i > 0 || j > 0;) {
      const [da, db] = MOVES[back[i * width + j]];
      pairs.push([a.slice(i - da, i), b.slice(j - db, j)]);
      i -= da;
      j -= db;
    }
    return pairs.reverse();
  }

  const joinText = units => units.map(unit => unit.text).join(' ').replace(/\s+([.,!?;:…])/g, '$1').trim();

  // Pairs the two subtitle tracks so that every entry shows both languages once.
  function combine(left, right) {
    const tracks = [clean(left), clean(right)];
    if (!tracks[0].length || !tracks[1].length) {
      return (tracks[0].length ? tracks[0] : tracks[1]).map(cue => [cue.start, cue.end, cue.text.replace(/\s*\n\s*/g, ' ')]);
    }
    const a = unitsOf(tracks[0]);
    const b = unitsOf(tracks[1]);
    // Long material is aligned in blocks of ~600 sentences to bound time and memory.
    const pairs = [];
    for (let i = 0, j = 0; i < a.length || j < b.length;) {
      let i2 = Math.min(a.length, i + 600);
      let j2 = b.length;
      if (i2 < a.length) {
        const cut = a[i2].start + 2000; // allow for the usual lag of the second track
        j2 = j;
        while (j2 < b.length && b[j2].start < cut) j2++;
        if (j2 - j > 1500) { j2 = j + 1500; }
      }
      if (i2 === i && j2 === j) { i2 = a.length; j2 = b.length; }
      const blockA = a.slice(i, i2);
      const blockB = b.slice(j, j2);
      if (!blockA.length) blockB.forEach(unit => pairs.push([[], [unit]]));
      else if (!blockB.length) blockA.forEach(unit => pairs.push([[unit], []]));
      else pairs.push(...align(blockA, blockB));
      i = i2;
      j = j2;
    }
    // Entry times follow a track taken from a subtitle file rather than from the panel.
    const master = left?.live && !right?.live ? 1 : 0;
    const rows = pairs.map(([unitsA, unitsB]) => {
      const timed = (master ? unitsB : unitsA).length ? (master ? unitsB : unitsA) : (master ? unitsA : unitsB);
      return [timed[0].start, Math.max(timed[0].start + 1, timed[timed.length - 1].end),
        [joinText(unitsA), joinText(unitsB)].filter(Boolean).join('\n')];
    }).sort((x, y) => x[0] - y[0]);
    // No overlaps; an entry shorter than 0.8 s is merged into the next one.
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const next = rows[i + 1];
      if (next && Math.min(row[1], next[0]) - row[0] < 800) {
        const mine = row[2].split('\n');
        const theirs = next[2].split('\n');
        next[0] = row[0];
        next[2] = mine.length === 2 && theirs.length === 2
          ? [mine[0] + ' ' + theirs[0], mine[1] + ' ' + theirs[1]].join('\n')
          : [...mine, ...theirs].join('\n');
        continue;
      }
      if (next && row[1] > next[0]) row[1] = next[0];
      out.push(row);
    }
    return out;
  }

  // Shift rows for a recording that started at `offset` ms and keep those inside it.
  // Converts subtitle times on the video clock into times in the recorded audio,
  // using the points [audioMs, mediaMs] taken while recording. This keeps subtitles
  // in sync at any playback speed, when the speed changes, and across pauses and
  // seeks; a part that was played twice gets its subtitles twice.
  function segmentsOf(points, audioLength) {
    const segments = [];
    for (let i = 0; i < points.length; i++) {
      const [a0, m0] = points[i];
      const next = points[i + 1];
      const [a1, m1] = next ?? [audioLength, m0 + (audioLength - a0) * (points[i].rate || 1)];
      // A seek shows up as a media jump that playback alone cannot explain.
      if (a1 <= a0 || m1 < m0 || m1 - m0 > (a1 - a0) * 16 + 1000) continue;
      segments.push([a0, m0, a1, m1]);
    }
    return segments;
  }

  function retime(rows, points, audioLength) {
    const segments = segmentsOf(points, audioLength);
    const out = [];
    for (const [start, end, text] of rows) {
      let piece = null;
      for (const [a0, m0, a1, m1] of segments) {
        const lo = Math.max(start, m0);
        const hi = Math.min(end, m1);
        if (hi <= lo) continue;
        const k = m1 > m0 ? (a1 - a0) / (m1 - m0) : 0;
        const from = a0 + (lo - m0) * k;
        const to = a0 + (hi - m0) * k;
        if (piece && from - piece[1] < 60) piece[1] = to;
        else {
          if (piece) out.push(piece);
          piece = [from, to, text];
        }
      }
      if (piece) out.push(piece);
    }
    out.sort((x, y) => x[0] - y[0]);
    const rowsOut = [];
    for (const [from, to, text] of out) {
      const start = Math.max(0, Math.round(from));
      const end = Math.min(audioLength, Math.round(to));
      const previous = rowsOut.at(-1);
      if (previous && previous[1] > start) previous[1] = start;
      if (previous && previous[1] - previous[0] < 100) rowsOut.pop();
      if (end - start >= 100) rowsOut.push([start, end, text]);
    }
    return rowsOut;
  }


  function srt(rows) {
    const pad = (value, size = 2) => String(value).padStart(size, '0');
    const stamp = ms => `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:` +
      `${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
    return rows.map(([start, end, text], i) => `${i + 1}\n${stamp(start)} --> ${stamp(end)}\n${text}`).join('\n\n') + '\n';
  }

  // ---------- ID3v2.3 (TIT2, TPE1, SYLT) ----------
  function utf16(text, terminate) {
    const bytes = new Uint8Array(2 + text.length * 2 + (terminate ? 2 : 0));
    bytes[0] = 0xff; bytes[1] = 0xfe;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      bytes[2 + i * 2] = code & 0xff;
      bytes[3 + i * 2] = code >> 8;
    }
    return bytes;
  }
  function concat(parts) {
    const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let offset = 0;
    for (const part of parts) { out.set(part, offset); offset += part.length; }
    return out;
  }
  function frame(id, body) {
    const header = new Uint8Array(10);
    for (let i = 0; i < 4; i++) header[i] = id.charCodeAt(i);
    new DataView(header.buffer).setUint32(4, body.length);
    return concat([header, body]);
  }
  const textFrame = (id, text) => frame(id, concat([Uint8Array.of(1), utf16(text, false)]));
  function syltFrame(rows) {
    const parts = [Uint8Array.of(1, 0x6d, 0x75, 0x6c, 2, 1), utf16('Bilingual Listening', true)];
    const time = value => {
      const bytes = new Uint8Array(4);
      new DataView(bytes.buffer).setUint32(0, Math.max(0, Math.min(0xffffffff, Math.round(value))));
      return bytes;
    };
    rows.forEach(([start, end, text], i) => {
      parts.push(utf16(text, true), time(start));
      if (i + 1 === rows.length || rows[i + 1][0] > end) parts.push(utf16('', true), time(end));
    });
    return frame('SYLT', concat(parts));
  }
  function id3(title, artist, rows) {
    const frames = [textFrame('TIT2', title || 'YouTube')];
    if (artist) frames.push(textFrame('TPE1', artist));
    if (rows.length) frames.push(syltFrame(rows));
    const body = concat(frames);
    const size = body.length;
    return concat([Uint8Array.of(0x49, 0x44, 0x33, 3, 0, 0,
      (size >> 21) & 0x7f, (size >> 14) & 0x7f, (size >> 7) & 0x7f, size & 0x7f), body]);
  }

  // ---------- MP3 encoding ----------
  function toInt16(source, from, count) {
    const out = new Int16Array(count);
    for (let i = 0; i < count; i++) {
      const value = Math.max(-1, Math.min(1, source[from + i] || 0));
      out[i] = value < 0 ? value * 32768 : value * 32767;
    }
    return out;
  }

  function encoder(sampleRate) {
    if (!globalThis.lamejs?.Mp3Encoder) throw new Error('MP3 encoder is unavailable.');
    const lame = new globalThis.lamejs.Mp3Encoder(2, sampleRate, KBPS);
    const chunks = [];
    let samples = 0;
    return {
      push(left, right) {
        for (let i = 0; i < left.length; i += FRAME) {
          const count = Math.min(FRAME, left.length - i);
          const data = lame.encodeBuffer(toInt16(left, i, count), toInt16(right, i, count));
          if (data.length) chunks.push(new Uint8Array(data));
        }
        samples += left.length;
      },
      get seconds() { return samples / sampleRate; },
      finish() {
        const data = lame.flush();
        if (data.length) chunks.push(new Uint8Array(data));
        return chunks;
      }
    };
  }

  // One folder dialog for both files. Chrome remembers the last folder ("id").
  // It must be opened from a click, so the stop click opens it right away.
  function pickFolder() {
    if (typeof window.showDirectoryPicker !== 'function') return null;
    return window.showDirectoryPicker({ id: 'dual-listening', mode: 'readwrite', startIn: 'downloads' });
  }

  async function exists(folder, name) {
    try { await folder.getFileHandle(name); return true; }
    catch (error) {
      if (error.name === 'NotFoundError') return false;
      if (error.name === 'TypeMismatchError') return true; // a folder with this name
      throw error;
    }
  }

  async function writeFile(folder, name, blob) {
    const handle = await folder.getFileHandle(name, { create: true });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
  }

  // Writes the MP3 and the SRT into the chosen folder under the same name.
  async function saveToFolder(folder, stem, files, hooks) {
    const namesFor = base => files.map(file => base + file.ext);
    let names = namesFor(stem);
    const taken = [];
    for (const name of names) if (await exists(folder, name)) taken.push(name);
    if (taken.length && !hooks.confirmOverwrite?.(taken)) {
      // Keep both names equal: the first number free for both files.
      for (let n = 1; ; n++) {
        names = namesFor(stem + ' (' + n + ')');
        let free = true;
        for (const name of names) if (await exists(folder, name)) { free = false; break; }
        if (free) break;
      }
    }
    hooks.saving?.(names);
    for (const [index, file] of files.entries()) await writeFile(folder, names[index], file.blob);
    return names;
  }

  // Returns {rows, files} once saved, or {rows, pending} when a click is needed to choose the folder.
  async function result(chunks, meta, rows, hooks = {}, folder = null) {
    const stem = fileStem(meta.title, meta.id);
    const mp3 = new Blob([id3(meta.title, meta.author, rows), ...chunks], { type: 'audio/mpeg' });
    const text = rows.length ? srt(rows) : '';
    const files = [{ ext: '.mp3', blob: mp3 },
      ...(text ? [{ ext: '.srt', blob: new Blob(['\ufeff' + text], { type: 'application/x-subrip' }) }] : [])];
    if (typeof window.showDirectoryPicker !== 'function') {
      const names = files.map(file => stem + file.ext);
      hooks.saving?.(names);
      files.forEach((file, index) => save(file.blob, names[index]));
      return { rows: rows.length, files: names };
    }
    const attempt = async picked => {
      let directory;
      try { directory = await (picked || pickFolder()); }
      catch (error) {
        // Cancelled, or opened without a click (the video ended): wait for the next click.
        if (error.name === 'AbortError' || error.name === 'SecurityError' || error.name === 'NotAllowedError')
          return { rows: rows.length, pending: () => attempt(pickFolder()) };
        throw error;
      }
      return { rows: rows.length, files: await saveToFolder(directory, stem, files, hooks) };
    };
    return attempt(folder);
  }

  // ---------- Capture while playing ----------
  const workletContexts = new WeakMap();
  async function tapNode(context, onBlock) {
    const url = document.documentElement.dataset.blTapWorklet;
    if (url && context.audioWorklet && typeof AudioWorkletNode === 'function') {
      try {
        if (!workletContexts.has(context)) workletContexts.set(context, context.audioWorklet.addModule(url));
        await workletContexts.get(context);
        const node = new AudioWorkletNode(context, 'bilingual-tap', {
          numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
          channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers'
        });
        node.port.onmessage = event => onBlock(event.data[0], event.data[1]);
        return { node, close() { node.port.onmessage = null; node.port.close(); } };
      } catch {
        workletContexts.delete(context);
      }
    }
    // Older fallback when the worklet cannot be loaded on this page.
    const node = context.createScriptProcessor(4096, 2, 2);
    node.onaudioprocess = event => {
      const input = event.inputBuffer;
      const left = input.getChannelData(0);
      onBlock(left.slice(), (input.numberOfChannels > 1 ? input.getChannelData(1) : left).slice());
    };
    return { node, close() { node.onaudioprocess = null; } };
  }

  // Records the stereo mix from `session.merger` (stereo on) or the video itself.
  async function record({ video, session, meta, captions, finished, hooks }) {
    let context;
    let source;
    let ownContext = false;
    let stream;
    if (session) {
      context = session.context;
      source = session.merger;
    } else {
      stream = video.captureStream();
      const tracks = stream.getAudioTracks();
      if (!tracks.length) throw new Error('no-audio');
      context = new AudioContext({ sampleRate: RATE });
      ownContext = true;
      source = context.createMediaStreamSource(new MediaStream(tracks));
    }
    const mp3 = encoder(context.sampleRate);
    let stopped = false;
    const points = [];
    const tap = await tapNode(context, (left, right) => {
      if (stopped || video.paused || video.seeking || video.ended) return;
      const rate = video.playbackRate || 1;
      const blockMs = left.length / context.sampleRate * 1000;
      // The block has just finished playing: its start lies blockMs * rate earlier on the video clock.
      const point = [mp3.seconds * 1000, video.currentTime * 1000 - blockMs * rate];
      point.rate = rate;
      points.push(point);
      mp3.push(left, right);
    });
    const silent = context.createGain();
    silent.gain.value = 0;
    source.connect(tap.node);
    tap.node.connect(silent);
    silent.connect(context.destination);
    if (context.state === 'suspended') void context.resume().catch(() => {});
    // folder: the directory picker opened by the click that stopped the recording (if any).
    const stop = folder => {
      if (stopped) return;
      if (!(folder instanceof Promise)) folder = null;
      stopped = true;
      video.removeEventListener('ended', stop);
      try { source.disconnect(tap.node); } catch {}
      tap.node.disconnect();
      tap.close();
      silent.disconnect();
      stream?.getTracks().forEach(track => track.stop());
      if (ownContext) void context.close().catch(() => {});
      const seconds = mp3.seconds;
      if (seconds < 0.5) { finished(false, 0); return; }
      const rows = retime(combine(captions()[0], captions()[1]), points, Math.round(seconds * 1000));
      void result(mp3.finish(), meta, rows, hooks, folder).then(saved => finished(true, seconds, saved),
        () => finished(true, seconds, null));
    };
    video.addEventListener('ended', stop);
    return { stop, worklet: !(tap.node instanceof ScriptProcessorNode), get seconds() { return mp3.seconds; } };
  }

  globalThis.bilingualMp3Export = { record, pickFolder, result, combine, retime, srt, id3, fileStem };
})();
