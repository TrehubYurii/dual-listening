// The panel on a YouTube watch page (a local stub) in Chromium (dist/chrome).
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageSettings } from './chromium.mjs';
import { MOBILE_WATCH_URL, WATCH_URL } from './youtube-stub.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
afterEach(() => browser.clearStorage());

async function watch() {
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(WATCH_URL);
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  return { page, errors };
}

test('the panel appears on a watch page without errors', async () => {
  const { page, errors } = await watch();
  assert.ok(await page.evaluate(() => Boolean(document.querySelector('[data-bl-panel]').shadowRoot)));
  await page.locator('[data-bl-panel] .brand:enabled').waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test('the panel lists the video\'s audio tracks for both channels', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page } = await watch();
  const selects = page.locator('[data-bl-panel] select');
  await page.waitForFunction(() => document.querySelector('[data-bl-panel]').shadowRoot.querySelectorAll('select option').length >= 4);
  const tracks = await selects.first().locator('option').allTextContents();
  assert.ok(tracks.some(text => /English/.test(text)) && tracks.some(text => /Ukrainian/.test(text)), tracks.join(' | '));
  await page.close();
});

test('each tab keeps its own settings', async () => {
  await browser.storage({ autoStereo: true });
  const first = await watch();
  assert.equal((await pageSettings(first.page)).autoStereo, true);

  await browser.storage({ autoStereo: false });
  const second = await watch();
  assert.equal((await pageSettings(second.page)).autoStereo, false, 'a new tab gets the new settings');
  assert.equal((await pageSettings(first.page)).autoStereo, true, 'an open tab keeps its settings');
  await first.page.close();
  await second.page.close();
});

test('opening or closing the panel stays on this page', async () => {
  await browser.storage({ panelEnabled: false, autoStereo: false });
  const { page } = await watch();
  const brand = page.locator('[data-bl-panel] .brand:enabled');
  await brand.click();
  await page.waitForFunction(() => document.querySelector('[data-bl-panel]').shadowRoot.querySelector('.brand').getAttribute('aria-pressed') === 'true');
  await page.waitForTimeout(300);
  assert.equal((await browser.storage()).panelEnabled, false, 'not saved for other tabs');
  await page.close();
});

test('MP3 and SRT are saved together into one folder, with one overwrite question', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page } = await watch();
  let answer = true;
  const dialogs = [];
  page.on('dialog', dialog => { dialogs.push(dialog.message()); void (answer ? dialog.accept() : dialog.dismiss()); });
  await page.evaluate(() => document.querySelector('video').play());
  const button = page.locator('[data-bl-panel] #bl-export-mp3');
  const status = page.locator('[data-bl-panel] #bl-mp3-status');
  const folder = () => page.evaluate(async () => {
    const out = {};
    for await (const [name, handle] of (await navigator.storage.getDirectory()).entries()) {
      const file = await handle.getFile();
      out[name] = { size: file.size, modified: file.lastModified, text: name.endsWith('.srt') ? await file.text() : '' };
    }
    return out;
  });
  async function record(count, previous = {}) {
    await button.click();
    await page.waitForTimeout(2500);
    await button.click();
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(250);
      const files = await folder();
      const changed = Object.keys(files).filter(name => files[name].modified !== previous[name]);
      if (changed.length === 2 && Object.keys(files).length === count) return files;
    }
    assert.fail('files were not saved: ' + await status.textContent() + ' ' + JSON.stringify(Object.keys(await folder())));
  }
  const times = files => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, file.modified]));

  const first = await record(2);
  const names = Object.keys(first).sort();
  assert.ok(names[0].endsWith('.mp3') && names[1].endsWith('.srt'), names.join(', '));
  assert.equal(names[0].slice(0, -4), names[1].slice(0, -4), 'same name');
  assert.match(names[0], /^Stub video \[abcdefghijk\]\.mp3$/);
  assert.ok(first[names[0]].size > 10000, 'audio was recorded');
  assert.match(first[names[1]].text, /Good morning\.\nДоброго ранку\./, 'each sentence is paired with its translation');
  assert.match(await status.textContent(), /\.mp3/, 'the status names the files being saved');
  assert.equal(await page.evaluate(() => window.__folderPicks), 1, 'one folder dialog');
  assert.deepEqual(dialogs, [], 'no question when nothing is overwritten');

  const second = await record(2, times(first));
  assert.deepEqual(Object.keys(second).sort(), names, 'overwritten in place');
  assert.equal(dialogs.length, 1, 'one overwrite question for both files');
  assert.ok(names.every(name => dialogs[0].includes(name)), dialogs[0]);

  answer = false;
  const third = await record(4, times(second));
  assert.deepEqual(Object.keys(third).sort(), [...names, names[0].replace('.mp3', ' (1).mp3'), names[1].replace('.srt', ' (1).srt')].sort());
  assert.equal(dialogs.length, 2);
  assert.equal(await page.evaluate(() => window.__folderPicks), 3, 'one folder dialog per recording');
  await page.close();
});

test('stereo plays the second track in a hidden player and can be swapped and turned off', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  const panel = '[data-bl-panel] ';
  const state = () => page.evaluate(() => {
    const frame = document.querySelector('iframe[src*="/watch"]');
    return {
      main: document.querySelector('#movie_player').getAudioTrack().id,
      other: frame?.contentDocument?.querySelector('#movie_player')?.getAudioTrack?.()?.id ?? null,
      hidden: frame ? frame.getAttribute('aria-hidden') : null
    };
  });
  await page.locator(panel + 'button', { hasText: 'Enable stereo' }).click();
  await page.waitForFunction(() => document.querySelector('iframe[src*="/watch"]')?.contentDocument?.querySelector('#movie_player')?.getAudioTrack?.()?.id === 'uk.3');
  assert.deepEqual(await state(), { main: 'en.4', other: 'uk.3', hidden: 'true' }, 'English on the left, Ukrainian in the hidden player');
  // YouTube refuses an embedded player inside a www.youtube.com page (error 152).
  assert.equal(await page.locator('iframe[src*="/embed/"]').count(), 0, 'the desktop site uses a watch page, not an embed');
  await page.locator(panel + 'button', { hasText: 'Disable stereo' }).waitFor();

  const swap = page.locator(panel + 'button.swap');
  await swap.click();
  assert.equal(await swap.getAttribute('aria-pressed'), 'true', 'channels swapped');
  await swap.click();
  assert.equal(await swap.getAttribute('aria-pressed'), 'false');

  await page.locator(panel + 'button', { hasText: 'Disable stereo' }).click();
  await page.waitForFunction(() => !document.querySelector('iframe[src*="/watch"]'));
  await page.locator(panel + 'button', { hasText: 'Enable stereo' }).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test('MP3 recording takes the stereo mix while stereo is on', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: true });
  const { page } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator('[data-bl-panel] button', { hasText: 'Disable stereo' }).waitFor({ timeout: 15000 });
  const button = page.locator('[data-bl-panel] #bl-export-mp3');
  await button.click();
  await page.waitForTimeout(2500);
  await button.click();
  await page.waitForFunction(async () => {
    let mp3 = 0;
    for await (const [name, handle] of (await navigator.storage.getDirectory()).entries()) {
      if (name.endsWith('.mp3')) mp3 = (await handle.getFile()).size;
    }
    return mp3 > 10000;
  }, null, { timeout: 15000, polling: 250 });
  await page.close();
});

test('on the mobile site a refused embed is left at once for a hidden watch page', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // m.youtube.com starts with the embedded player; here YouTube refuses it (error 152).
  await page.goto(MOBILE_WATCH_URL + '&noembed=1');
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator('[data-bl-panel] button:enabled', { hasText: 'Enable stereo' }).click();
  // Without the fix the extension waited 25 s on the refused embed and then gave up.
  await page.waitForFunction(() => document.querySelector('iframe[src*="/watch"]')?.contentDocument
    ?.querySelector('#movie_player')?.getAudioTrack?.()?.id === 'uk.3', null, { timeout: 12000 });
  await page.waitForFunction(() => document.querySelector('[data-bl-panel]').shadowRoot
    .querySelector('p[role=status]').textContent === '', null, { timeout: 15000 });
  assert.equal(await page.locator('iframe[src*="/embed/"]').count(), 0, 'the refused embed is gone');
  assert.deepEqual(errors, []);
  await page.close();
});

test('without Premium: after an ad in the hidden watch page, both tracks play in sync', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(WATCH_URL + '&ad=1');
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator('[data-bl-panel] button:enabled', { hasText: 'Enable stereo' }).click();
  await page.waitForFunction(() => /An ad is playing in the second player/.test(
    document.querySelector('[data-bl-panel]').shadowRoot.textContent));
  assert.equal(await page.locator('iframe[src*="/watch"]').getAttribute('aria-hidden'), 'false', 'the ad is shown so that it can be skipped');
  assert.equal(await page.evaluate(() => [...document.querySelector('iframe[src*="/watch"]').contentDocument.querySelectorAll('video')]
    .every(video => video.muted)), true, 'the ad in the second player is not heard');
  await page.waitForFunction(() => {
    const helper = document.querySelector('iframe[src*="/watch"]')?.contentDocument?.querySelector('video');
    const main = document.querySelector('video');
    return helper && !helper.closest('.ad-showing') && !main.paused && !helper.paused &&
      main.currentTime > 1 && Math.abs(main.currentTime - helper.currentTime) < 0.5 &&
      document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent === '';
  }, null, { timeout: 30000 });
  assert.equal(await page.locator('iframe[src*="/watch"]').getAttribute('aria-hidden'), 'true', 'hidden again after the ad');
  assert.deepEqual(errors, []);
  await page.close();
});

test('before the first play the hidden watch page waits for the main video', async () => {
  // Default settings: stereo starts with the page, while the main video is still paused.
  await browser.storage({ panelEnabled: true });
  const page = await browser.page();
  await page.goto(WATCH_URL + '&autoplay=1');
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('iframe[src*="/watch"]')?.contentDocument?.querySelector('video')?.readyState >= 2);
  await page.waitForTimeout(2000);
  const helper = () => page.evaluate(() => {
    const video = document.querySelector('iframe[src*="/watch"]').contentDocument.querySelector('video');
    return { paused: video.paused, time: video.currentTime };
  });
  const held = await helper();
  assert.equal(held.paused, true, 'the second track does not run ahead of a paused main video');
  assert.ok(held.time < 1, `it stays at the start (${held.time})`);
  await page.evaluate(() => document.querySelector('video').play());
  await page.waitForFunction(() => {
    const main = document.querySelector('video');
    const other = document.querySelector('iframe[src*="/watch"]').contentDocument.querySelector('video');
    return !other.paused && main.currentTime > 1 && Math.abs(main.currentTime - other.currentTime) < 0.5;
  }, null, { timeout: 20000 });
  await page.close();
});

// An ad blocker that blocks YouTube's own requests (here log_event, as reported from a Mac)
// breaks the hidden second player. The panel then only asks to turn the blocker off.
test('with an ad blocker the panel is replaced by a request to turn it off', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let blocking = true;
  await page.route(/\/youtubei\/v1\/log_event/, route => blocking ? route.abort('blockedbyclient') : route.fallback());
  await page.goto(WATCH_URL);
  const warning = page.locator('[data-bl-adblock]');
  await warning.waitFor({ state: 'attached', timeout: 15000 });
  assert.match(await page.evaluate(() => document.querySelector('[data-bl-adblock]').shadowRoot.textContent),
    /ad blocker/i, 'it names the ad blocker');
  await page.waitForTimeout(1000);
  assert.equal(await page.locator('[data-bl-panel]').count(), 0, 'no panel while the blocker is on');

  blocking = false;
  await page.evaluate(() => document.querySelector('[data-bl-adblock]').shadowRoot.querySelector('button').click());
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  assert.equal(await warning.count(), 0, 'the request disappears once the blocker is off');
  assert.deepEqual(errors, []);
  await page.close();
});
