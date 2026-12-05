// The two-file player (player/player.html) in Chromium: two generated WAV files,
// one tone each, played on one clock and mixed into separate ears.
/* global dualListeningPlayer */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extensionUrl, launch } from './chromium.mjs';

const RATE = 22050;

// A mono 16-bit WAV with a sine tone.
function wav(frequency, seconds) {
  const samples = Math.round(RATE * seconds);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0); buffer.writeUInt32LE(36 + samples * 2, 4); buffer.write('WAVE', 8);
  buffer.write('fmt ', 12); buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(RATE, 24); buffer.writeUInt32LE(RATE * 2, 28); buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36); buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) buffer.writeInt16LE(Math.round(Math.sin(2 * Math.PI * frequency * i / RATE) * 12000), 44 + i * 2);
  return buffer;
}

let browser;
let folder;
let files;
before(async () => {
  folder = mkdtempSync(join(tmpdir(), 'dl-player-'));
  files = [join(folder, 'low.wav'), join(folder, 'high.wav')];
  writeFileSync(files[0], wav(440, 6));
  writeFileSync(files[1], wav(1760, 4));
  browser = await launch({ acceptDownloads: true });
});
after(async () => { await browser?.close(); rmSync(folder, { recursive: true, force: true }); });

async function player({ load = true } = {}) {
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(extensionUrl('player/player.html'));
  await page.locator('body[data-ready="true"]').waitFor();
  if (load) {
    await page.locator('#cardA input[type=file]').setInputFiles(files[0]);
    await page.locator('#cardB input[type=file]').setInputFiles(files[1]);
    await page.waitForFunction(() => dualListeningPlayer.sources().every(source => Number.isFinite(source.duration)));
  }
  return { page, errors };
}

// Energy of each tone in each output channel of an offline render of the current mix.
function toneLevels(page, start = 0, end = 2) {
  return page.evaluate(async ([start, end]) => {
    const decoder = new OfflineAudioContext(2, 1, 44100);
    const inputs = [...document.querySelectorAll('.source input[type=file]')].map(input => input.files[0]);
    const buffers = await Promise.all(inputs.map(async file => decoder.decodeAudioData(await file.arrayBuffer())));
    const rendered = await dualListeningPlayer.renderMix(buffers, start, end);
    // Goertzel: amplitude of one frequency.
    const level = (data, frequency) => {
      const k = 2 * Math.cos(2 * Math.PI * frequency / rendered.sampleRate);
      let a = 0; let b = 0;
      for (const x of data) { const c = x + k * a - b; b = a; a = c; }
      return Math.sqrt(a * a + b * b - k * a * b) / data.length * 2;
    };
    return [0, 1].map(channel => {
      const data = rendered.getChannelData(channel);
      return { low: level(data, 440), high: level(data, 1760) };
    });
  }, [start, end]);
}

test('the toolbar button page: Ukrainian interface, both modes and the authors', async () => {
  const { page, errors } = await player({ load: false });
  assert.equal(await page.locator('.brand span').textContent(), 'Подвійне прослуховування');
  assert.equal(await page.locator('#modeFiles').textContent(), 'Два файли');
  assert.equal(await page.locator('#modeYoutube').getAttribute('href'), '../options/options.html');
  assert.match(await page.locator('footer').textContent(), /Claude & ChatGPT & Yurii Trehub/);
  assert.equal(await page.locator('#cardA .name').textContent(), 'Файл не вибрано');
  assert.deepEqual(errors, []);
  await page.close();
});

test('two files load with their names and the timeline is as long as the longer one', async () => {
  const { page, errors } = await player();
  assert.equal(await page.locator('#cardA .name').textContent(), 'low.wav');
  assert.equal(await page.locator('#cardB .name').textContent(), 'high.wav');
  assert.equal(await page.locator('#total').textContent(), '0:06');
  assert.deepEqual(errors, []);
  await page.close();
});

test('by default A is only in the left ear and B only in the right', async () => {
  const { page } = await player();
  const [left, right] = await toneLevels(page);
  assert.ok(left.low > 0.1 && left.high < 0.01, JSON.stringify(left));
  assert.ok(right.high > 0.1 && right.low < 0.01, JSON.stringify(right));
  await page.close();
});

test('swap, mono and mute change the mix', async () => {
  const { page } = await player();
  await page.locator('#swap').check();
  let [left, right] = await toneLevels(page);
  assert.ok(left.high > 0.1 && left.low < 0.01, 'swapped: B on the left');
  assert.ok(right.low > 0.1 && right.high < 0.01, 'swapped: A on the right');
  await page.locator('#swap').uncheck();
  await page.locator('#mono').check();
  [left, right] = await toneLevels(page);
  assert.ok(left.low > 0.05 && left.high > 0.05 && right.low > 0.05 && right.high > 0.05, 'mono: both everywhere');
  await page.locator('#mono').uncheck();
  await page.locator('#cardB .muted-box').check();
  [, right] = await toneLevels(page);
  assert.ok(right.high < 0.01, 'B muted');
  await page.locator('#reset').click();
  await page.close();
});

test('an offset delays a source on the shared timeline', async () => {
  const { page } = await player();
  await page.locator('#cardB .offsetText').fill('3');
  await page.locator('#cardB .offsetText').press('Enter');
  assert.equal(await page.locator('#total').textContent(), '0:07', '3 s + 4 s of B');
  const [, right] = await toneLevels(page, 0, 2);
  assert.ok(right.high < 0.01, 'B has not started in the first 2 s');
  const [, later] = await toneLevels(page, 3.5, 5);
  assert.ok(later.high > 0.1, 'B plays after its offset');
  await page.locator('#reset').click();
  await page.close();
});

test('playing runs both files on one clock; pause stops both', async () => {
  const { page, errors } = await player();
  await page.locator('#play').click();
  await page.waitForFunction(() => dualListeningPlayer.state.t > 1.2, null, { timeout: 10000 });
  const playing = await page.evaluate(() => ({ t: dualListeningPlayer.state.t, sources: dualListeningPlayer.sources(), gains: dualListeningPlayer.gains() }));
  assert.ok(playing.sources.every(source => !source.paused), 'both play');
  for (const source of playing.sources) assert.ok(Math.abs(source.time - playing.t) < 0.3, `in sync: ${source.time} vs ${playing.t}`);
  assert.deepEqual(playing.gains[0][1].map(x => Math.round(x * 100) / 100), [0, 0], 'A has nothing on the right');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => dualListeningPlayer.sources().every(source => source.paused));
  assert.equal(await page.locator('#play').textContent(), '▶');
  assert.deepEqual(errors, []);
  await page.close();
});

test('speed applies to both files and is remembered', async () => {
  const { page } = await player();
  await page.locator('#rate').selectOption('1.5');
  await page.locator('#play').click();
  await page.waitForFunction(() => dualListeningPlayer.sources().every(source => !source.paused && source.rate > 1.4));
  await page.locator('#play').click();
  for (let i = 0; i < 30 && (await browser.storage()).dualPlayer?.rate !== 1.5; i++) await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal((await browser.storage()).dualPlayer?.rate, 1.5, 'saved');
  await page.reload();
  await page.locator('body[data-ready="true"]').waitFor();
  assert.equal(await page.locator('#rate').inputValue(), '1.5');
  await page.locator('#reset').click();
  await page.close();
});

test('a change made right before the page closes is kept', async () => {
  const { page } = await player({ load: false });
  await page.locator('#swap').check();
  await page.reload();
  await page.locator('body[data-ready="true"]').waitFor();
  assert.equal(await page.locator('#swap').isChecked(), true);
  await page.locator('#reset').click();
  await page.close();
});

test('A-B points and the MP3 export of that part', async () => {
  const { page } = await player();
  await page.evaluate(() => dualListeningPlayer.seekTo(1));
  await page.locator('#markA').click();
  await page.evaluate(() => dualListeningPlayer.seekTo(2));
  await page.locator('#markB').click();
  assert.equal(await page.locator('#abInfo').textContent(), 'A 0:01 – B 0:02 · Повтор A–B');
  await page.locator('input[name="exportRange"][value="ab"]').check();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  assert.equal(download.suggestedFilename(), 'low + high.mp3');
  const mp3 = readFileSync(await download.path());
  assert.ok(mp3.length > 5000 && mp3.length < 60000, `about 1 s of 192 kbps MP3, got ${mp3.length} bytes`);
  assert.equal(mp3[0], 0xff, 'starts with an MPEG frame');
  assert.match(await page.locator('#exportStatus').textContent(), /low \+ high\.mp3/);
  await page.locator('#reset').click();
  await page.close();
});

test('export asks for files first', async () => {
  const { page } = await player({ load: false });
  await page.locator('#export').click();
  assert.equal(await page.locator('#exportStatus').textContent(), 'Спершу виберіть хоча б один файл.');
  await page.close();
});

test('the YouTube settings page links back to the two-file mode', async () => {
  const page = await browser.page();
  await page.goto(extensionUrl('options/options.html'));
  await page.locator('#languageProfile:enabled').waitFor();
  assert.equal(await page.locator('#modeFiles').getAttribute('href'), '../player/player.html');
  assert.match(await page.locator('#modeFiles').textContent(), /^Два файли/);
  assert.match(await page.locator('header').textContent(), /^Подвійне прослуховування/);
  await page.close();
});

test('the player fits a phone screen', async () => {
  const { page } = await player();
  await page.setViewportSize({ width: 393, height: 851 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(overflow <= 0, `scrolls sideways by ${overflow}px`);
  await page.close();
});
