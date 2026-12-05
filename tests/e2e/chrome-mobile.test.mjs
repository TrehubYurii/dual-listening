// The mobile site (m.youtube.com) on a phone-sized touch screen, as in Firefox for Android.
// Chromium emulates the phone here; tests/e2e/firefox.test.mjs covers the same page in Gecko.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { extensionUrl, launch } from './chromium.mjs';
import { MOBILE_BARE_URL, MOBILE_WATCH_URL, stubOptions } from './youtube-stub.mjs';

const phone = {
  viewport: { width: 393, height: 851 },
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:149.0) Gecko/149.0 Firefox/149.0'
};
let browser;
before(async () => { browser = await launch(phone); });
after(() => browser?.close());
afterEach(() => { stubOptions.requirePot = false; return browser.clearStorage(); });

async function watch(url = MOBILE_WATCH_URL) {
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  return { page, errors };
}

const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('on m.youtube.com the panel sits right under the player', async () => {
  const { page, errors } = await watch();
  const parent = await page.evaluate(() => document.querySelector('[data-bl-panel]').parentElement.tagName.toLowerCase());
  assert.equal(parent, 'ytm-single-column-watch-next-results-renderer');
  const [player, panel] = await Promise.all(['#player-container-id', '[data-bl-panel]'].map(s => page.locator(s).boundingBox()));
  assert.ok(panel.y >= player.y + player.height - 1, 'below the player');
  assert.deepEqual(errors, []);
  await page.close();
});

test('while the list under the player is missing, the panel gets its own place after the player', async () => {
  const { page } = await watch(MOBILE_BARE_URL);
  assert.equal(await page.evaluate(() => {
    const host = document.querySelector('[data-bl-panel]');
    return host.parentElement.id === 'bl-mobile-mount' && host.parentElement.previousElementSibling.id === 'player-container-id';
  }), true);
  await page.close();
});

test('the expanded panel fits the phone screen and has finger-sized controls', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page } = await watch();
  await page.locator('[data-bl-panel] .brand:enabled').waitFor();
  assert.ok(await overflow(page) <= 0, 'no sideways scrolling');
  const small = await page.evaluate(() => {
    const root = document.querySelector('[data-bl-panel]').shadowRoot;
    const width = document.documentElement.clientWidth;
    return [...root.querySelectorAll('button:not([hidden]), select')]
      .map(element => [element.textContent.trim().slice(0, 20) || element.className, element.getBoundingClientRect()])
      .filter(([, box]) => box.width > 0)
      .filter(([, box]) => box.height < 40 || box.right > width + 1)
      .map(([name, box]) => `${name} ${Math.round(box.width)}x${Math.round(box.height)} at ${Math.round(box.x)}`);
  });
  assert.deepEqual(small, [], 'every control is at least 40 px high and on screen');
  await page.close();
});

test('on a phone no icon in the volume and speed rows covers a button', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page } = await watch();
  await page.locator('[data-bl-panel] .brand:enabled').waitFor();
  const overlaps = await page.evaluate(() => {
    const root = document.querySelector('[data-bl-panel]').shadowRoot;
    const boxes = row => [...row.querySelectorAll('.adjustment-prefix>*, :scope>button, :scope>input, :scope>output')]
      .map(element => [element.textContent.trim() || element.tagName.toLowerCase(), element.getBoundingClientRect()])
      .filter(([, box]) => box.width > 0);
    const found = [];
    for (const row of root.querySelectorAll('.volume')) {
      const items = boxes(row);
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const [[a, p], [b, q]] = [items[i], items[j]];
        if (p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1) found.push(`${a} / ${b} in .${row.className.replace(/ /g, '.')}`);
      }
    }
    return found;
  });
  assert.deepEqual(overlaps, []);
  await page.close();
});

test('with default settings stereo waits for a tap on the title, then starts', async () => {
  const { page } = await watch();
  await page.locator('[data-bl-panel] .brand:enabled').waitFor();
  await page.evaluate(() => document.querySelector('video').play());
  await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(() => document.querySelector('iframe[src*="/embed/"], iframe[src*="/watch"]')), null, 'no second player before the tap');
  assert.equal(await page.locator('[data-bl-panel] .brand').getAttribute('aria-pressed'), 'false');
  await page.locator('[data-bl-panel] .brand').tap();
  await page.waitForFunction(() => document.querySelector('iframe[src*="/embed/"]'), null, { timeout: 15000 });
  await page.close();
});

test('stereo and MP3 + SRT saving work by touch on the mobile site', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  const panel = '[data-bl-panel] ';
  await page.locator(panel + 'button', { hasText: 'Enable stereo' }).tap();
  await page.waitForFunction(() => document.querySelector('iframe[src*="/embed/"]')?.contentDocument
    ?.querySelector('#movie_player')?.getAudioTrack?.()?.id === 'uk.3');
  assert.match(await page.locator('iframe[src*="/embed/"]').getAttribute('src'), /^https:\/\/m\.youtube\.com\/embed\//, 'the hidden player is on the same site');

  const button = page.locator(panel + '#bl-export-mp3');
  await button.tap();
  await page.waitForTimeout(2500);
  await button.tap();
  await page.waitForFunction(async () => {
    const names = [];
    for await (const [name] of (await navigator.storage.getDirectory()).entries()) names.push(name);
    return names.some(name => name.endsWith('.mp3')) && names.some(name => name.endsWith('.srt'));
  }, null, { timeout: 15000, polling: 250 });
  assert.deepEqual(errors, []);
  await page.close();
});

test('before the first play the panel says to start the video instead of showing a dead button', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  // Until the first tap the mobile player has no media and lists no audio tracks.
  await page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play;
    let started = false;
    document.addEventListener('DOMContentLoaded', () => {
      const player = document.getElementById('movie_player');
      if (window !== top || !player) return;
      const video = player.querySelector('video');
      const source = video.getAttribute('src');
      video.removeAttribute('src');
      video.load();
      const list = player.getAvailableAudioTracks;
      player.getAvailableAudioTracks = () => started ? list() : [];
      HTMLMediaElement.prototype.play = function () {
        if (this === video && !started) { started = true; video.src = source; }
        return original.call(this);
      };
    });
  });
  await page.goto(MOBILE_WATCH_URL);
  const status = page.locator('[data-bl-panel] p[role=status]').first();
  await page.waitForFunction(() => /Play the video to load its audio tracks/.test(
    document.querySelector('[data-bl-panel]')?.shadowRoot?.querySelector('p[role=status]')?.textContent ?? ''));
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator('[data-bl-panel] button:enabled', { hasText: 'Enable stereo' }).waitFor();
  assert.doesNotMatch(await status.textContent(), /Play the video to load/);
  await page.close();
});

test('a hidden player that waits for a tap is started by the next tap on the page', async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page, errors } = await watch(MOBILE_WATCH_URL + '&cued=1');
  await page.evaluate(() => document.querySelector('video').play());
  const panel = '[data-bl-panel] ';
  await page.locator(panel + 'button', { hasText: 'Enable stereo' }).tap();
  const status = () => page.evaluate(() => document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent);
  await page.waitForFunction(() => /Press ▶ in the second player below the panel/.test(
    document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent), null, { timeout: 30000 });
  const helper = () => page.evaluate(() => {
    const player = document.querySelector('iframe[src*="/embed/"], iframe[src*="/watch"]').contentDocument.querySelector('#movie_player');
    return { state: player.getPlayerState(), track: player.getAudioTrack().id, muted: player.querySelector('video').muted };
  });
  assert.equal((await helper()).state, 5, 'still cued without a tap');
  const frameShown = () => page.evaluate(() => document.querySelector('iframe[src*="/embed/"], iframe[src*="/watch"]').getAttribute('aria-hidden') === 'false');
  assert.equal(await frameShown(), true, 'the second player is shown so that it can be started by hand');
  await page.locator('.slim-video-information').tap();
  await page.waitForFunction(() => document.querySelector('iframe[src*="/embed/"], iframe[src*="/watch"]').contentDocument
    .querySelector('#movie_player').getPlayerState() !== 5, null, { timeout: 5000 });
  await page.waitForFunction(() => document.querySelector('iframe[src*="/embed/"], iframe[src*="/watch"]').contentDocument
    .querySelector('#movie_player').getAudioTrack().id === 'uk.3', null, { timeout: 25000 });
  const started = await helper();
  assert.equal(started.muted, true, 'the helper is muted, it only feeds the mix');
  await page.waitForFunction(() => !/Press ▶ in the second player/.test(
    document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent), null, { timeout: 25000 });
  assert.doesNotMatch(await status(), /YouTube/);
  assert.equal(await frameShown(), false, 'hidden again once it plays');
  assert.deepEqual(errors, []);
  await page.close();
});

for (const ad of [false, true]) test(`stereo starts when, as in Firefox, a paused element gives no audio to capture${ad ? ', after an ad in the second player' : ''}`, async () => {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  await page.addInitScript(() => {
    if (window === top) return;
    const original = HTMLMediaElement.prototype.captureStream;
    HTMLMediaElement.prototype.captureStream = function () {
      const real = original.call(this);
      const stream = new MediaStream();
      const sync = () => {
        if (this.paused) return;
        for (const track of real.getAudioTracks()) if (!stream.getTrackById(track.id)) stream.addTrack(track);
      };
      this.addEventListener('playing', sync);
      sync();
      return stream;
    };
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(MOBILE_WATCH_URL + (ad ? '&ad=1' : ''));
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator('[data-bl-panel] button:enabled', { hasText: 'Enable stereo' }).tap();
  if (ad) {
    await page.waitForFunction(() => /An ad is playing in the second player/.test(
      document.querySelector('[data-bl-panel]').shadowRoot.textContent));
  }
  await page.waitForFunction(() => {
    const status = document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent;
    const helper = document.querySelector('iframe[src*="/embed/"]')?.contentDocument?.querySelector('video');
    const main = document.querySelector('video');
    return status === '' && !main.paused && helper && !helper.paused && !helper.closest('.ad-showing') &&
      main.currentTime > 1 && Math.abs(main.currentTime - helper.currentTime) < 0.5;
  }, null, { timeout: 30000 });
  assert.match(await page.locator('[data-bl-panel] button', { hasText: /stereo/ }).first().textContent(), /Disable stereo/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('subtitles work on the mobile player, also when YouTube requires its token', async () => {
  stubOptions.requirePot = true;
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  // Before this release the button said "Subtitles unavailable" on the mobile player.
  const captions = page.locator('[data-bl-panel] button.captions', { hasText: /^Turn (on|off) subtitles$/ });
  await captions.waitFor();
  assert.equal(await captions.getAttribute('aria-pressed'), 'false');
  await captions.tap();
  await page.waitForFunction(() => document.querySelector('#movie_player').isSubtitlesOn());
  assert.equal(await captions.getAttribute('aria-pressed'), 'true', 'the panel follows the player');
  await captions.tap();
  await page.waitForFunction(() => !document.querySelector('#movie_player').isSubtitlesOn());
  assert.equal(await captions.getAttribute('aria-pressed'), 'false', 'off again, although the player still names a default track');

  // The subtitle file saved next to the MP3 is read with the player's token.
  const button = page.locator('[data-bl-panel] #bl-export-mp3');
  await button.tap();
  await page.waitForTimeout(2500);
  await button.tap();
  let srt = '';
  for (let i = 0; i < 60 && !srt; i++) {
    await page.waitForTimeout(250);
    srt = await page.evaluate(async () => {
      for await (const [name, handle] of (await navigator.storage.getDirectory()).entries()) {
        if (name.endsWith('.srt')) return (await handle.getFile()).text();
      }
      return '';
    });
  }
  assert.match(srt, /Good morning\.\nДоброго ранку\./);
  assert.deepEqual(errors, []);
  await page.close();
});

test('the settings page fits a phone screen', async () => {
  const page = await browser.page();
  await page.goto(extensionUrl('options/options.html'));
  await page.locator('#languageProfile:enabled').waitFor();
  assert.ok(await overflow(page) <= 0, 'settings: no sideways scrolling');
  const [first, second] = await Promise.all([0, 1].map(i => page.locator('main section').nth(i).boundingBox()));
  assert.ok(second.y >= first.y + first.height - 1, 'the two language lists are stacked');
  await page.locator('#help').tap();
  await page.waitForURL(/help\.html$/);
  assert.ok(await overflow(page) <= 0, 'guide: no sideways scrolling');
  const section = page.locator('section.pair').first();
  const [en, uk] = await Promise.all(['[lang=en]', '[lang=uk]'].map(s => section.locator(s).boundingBox()));
  assert.ok(uk.y >= en.y + en.height - 1, 'the guide shows one language under the other');
  await page.close();
});
