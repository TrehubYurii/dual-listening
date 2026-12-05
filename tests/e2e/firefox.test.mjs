// End-to-end tests in Firefox with the built extension (dist/firefox), through
// geckodriver and WebDriver BiDi. Needs Firefox 149+, geckodriver and openssl, and the
// right to listen on port 443 (CI lowers net.ipv4.ip_unprivileged_port_start).
// Run with: npm run test:e2e:firefox
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Browser, Builder, By, until } from 'selenium-webdriver';
import firefox from 'selenium-webdriver/firefox.js';
import ScriptManager from 'selenium-webdriver/bidi/scriptManager.js';
import { GECKO_ID } from '../../scripts/build.mjs';
import { startStub } from './https-stub.mjs';
import { MOBILE_WATCH_URL, WATCH_URL, testHooks } from './youtube-stub.mjs';

const EXTENSION = fileURLToPath(new URL('../../dist/firefox', import.meta.url));
const UUID = '6f0c6a52-1d3e-4b7a-9a43-6d0f0a7b8c11';
const OPTIONS = `moz-extension://${UUID}/options/options.html`;
let driver;
let stub;
let downloads;

before(async () => {
  stub = await startStub(Number(process.env.STUB_PORT || 443));
  downloads = mkdtempSync(join(tmpdir(), 'bl-downloads-'));
  const options = new firefox.Options()
    .addArguments('-headless')
    .setAcceptInsecureCerts(true)
    .enableBidi()
    .setPreference('network.dns.localDomains', 'www.youtube.com,m.youtube.com')
    .setPreference('extensions.webextensions.uuids', JSON.stringify({ [GECKO_ID]: UUID }))
    .setPreference('intl.locale.requested', 'uk')
    .setPreference('media.autoplay.default', 0)
    .setPreference('browser.download.folderList', 2)
    .setPreference('browser.download.dir', downloads)
    .setPreference('browser.download.useDownloadDir', true)
    .setPreference('browser.download.always_ask_before_handling_new_types', false);
  if (process.env.FIREFOX_BIN) options.setBinary(process.env.FIREFOX_BIN);
  // System access lets the test open moz-extension:// pages, which plain WebDriver navigation refuses.
  const service = new firefox.ServiceBuilder().addArguments('--allow-system-access');
  driver = await new Builder().forBrowser(Browser.FIREFOX).setFirefoxOptions(options).setFirefoxService(service).build();
  await driver.installAddon(EXTENSION, true);
  const scripts = await ScriptManager([], driver);
  await scripts.addPreloadScript(`() => { ${testHooks} delete window.showDirectoryPicker; }`);
});

after(async () => {
  await driver?.quit();
  stub?.close();
  if (downloads) rmSync(downloads, { recursive: true, force: true });
});

async function waitForProfiles() {
  await driver.wait(() => driver.executeScript(
    'const s = document.querySelector("#languageProfile"); return Boolean(s && !s.disabled && s.options.length > 1)'), 15000);
}

async function openExtensionPage(url) {
  await driver.setContext(firefox.Context.CHROME);
  try {
    await driver.executeScript('openTrustedLinkIn(arguments[0], "current")', url);
  } finally {
    await driver.setContext(firefox.Context.CONTENT);
  }
  await driver.wait(async () => (await driver.getCurrentUrl()) === url, 10000);
}

test('the settings page lists language profiles', async () => {
  await openExtensionPage(OPTIONS);
  await waitForProfiles();
  const count = await driver.executeScript('return document.querySelectorAll("#languageProfile option").length');
  assert.ok(count > 100, String(count));
});

test('the panel appears on a YouTube watch page', async () => {
  await driver.get(WATCH_URL);
  await driver.wait(until.elementLocated(By.css('[data-bl-panel]')), 15000);
});

test('without a folder picker MP3 and SRT are downloaded with the same name', async () => {
  await openExtensionPage(OPTIONS);
  await waitForProfiles();
  await driver.executeAsyncScript('chrome.storage.local.set({panelEnabled: true, autoStereo: false}).then(arguments[0])');
  await driver.get(WATCH_URL);
  await driver.wait(until.elementLocated(By.css('[data-bl-panel]')), 15000);
  await driver.executeAsyncScript('document.querySelector("video").play().then(arguments[0], arguments[0])');
  const button = await driver.wait(async () => {
    const found = await driver.executeScript('return document.querySelector("[data-bl-panel]").shadowRoot.querySelector("#bl-export-mp3")');
    return found && await found.isDisplayed() ? found : null;
  }, 15000);
  await button.click();
  await driver.sleep(3000);
  await button.click();
  let files = [];
  for (let i = 0; i < 40; i++) {
    await driver.sleep(250);
    files = readdirSync(downloads).filter(name => /\.(mp3|srt)$/.test(name) && !readdirSync(downloads).includes(name + '.part'));
    if (files.length >= 2) break;
  }
  const status = await driver.executeScript('return document.querySelector("[data-bl-panel]").shadowRoot.querySelector("#bl-mp3-status").textContent');
  files.sort();
  const video = await driver.executeScript('const v = document.querySelector("video"); return [v.paused, v.currentTime, v.readyState].join(" ")');
  assert.equal(files.length, 2, `${files.join(', ')} | status: ${status} | video paused, time, state: ${video}`);
  assert.ok(files[0].endsWith('.mp3') && files[1].endsWith('.srt'), files.join(', '));
  assert.equal(files[0].slice(0, -4), files[1].slice(0, -4));
});

test('stereo plays the second track in a hidden player', async () => {
  await openExtensionPage(OPTIONS);
  await waitForProfiles();
  await driver.executeAsyncScript('chrome.storage.local.set({panelEnabled: true, autoStereo: true}).then(arguments[0])');
  await driver.get(WATCH_URL);
  await driver.wait(until.elementLocated(By.css('[data-bl-panel]')), 15000);
  await driver.executeAsyncScript('document.querySelector("video").play().then(arguments[0], arguments[0])');
  const other = 'return document.querySelector(\'iframe[src*="/watch"]\')?.contentDocument?.querySelector("#movie_player")?.getAudioTrack?.()?.id ?? null';
  await driver.wait(async () => (await driver.executeScript(other)) === 'uk.3', 20000).catch(async () => {
    const status = await driver.executeScript('return [...document.querySelector("[data-bl-panel]").shadowRoot.querySelectorAll("button, [role=status]")].map(n => n.textContent).join(" | ")');
    assert.fail('stereo did not connect: ' + status);
  });
  assert.equal(await driver.executeScript('return document.querySelector("#movie_player").getAudioTrack().id'), 'en.4');
});

test('on the mobile site (as in Firefox for Android) the panel appears under the player and stereo connects', async () => {
  await openExtensionPage(OPTIONS);
  await waitForProfiles();
  await driver.executeAsyncScript('chrome.storage.local.set({panelEnabled: true, autoStereo: true}).then(arguments[0])');
  await driver.get(MOBILE_WATCH_URL);
  await driver.wait(until.elementLocated(By.css('ytm-single-column-watch-next-results-renderer > [data-bl-panel]')), 15000);
  await driver.executeAsyncScript('document.querySelector("video").play().then(arguments[0], arguments[0])');
  const other = 'return document.querySelector(\'iframe[src*="/embed/"]\')?.contentDocument?.querySelector("#movie_player")?.getAudioTrack?.()?.id ?? null';
  await driver.wait(async () => (await driver.executeScript(other)) === 'uk.3', 20000);
});

// Gecko gives no audio to capture from a paused element; stereo used to stay paused
// after an ad in the second player because it waited for that capture.
test('after an ad in the hidden player, both tracks play in sync (no Premium)', async () => {
  await openExtensionPage(OPTIONS);
  await waitForProfiles();
  await driver.executeAsyncScript('chrome.storage.local.set({panelEnabled: true, autoStereo: true}).then(arguments[0])');
  await driver.get(WATCH_URL + '&ad=1');
  await driver.wait(until.elementLocated(By.css('[data-bl-panel]')), 15000);
  await driver.executeAsyncScript('document.querySelector("video").play().then(arguments[0], arguments[0])');
  const synced = `const helper = document.querySelector('iframe[src*="/watch"]')?.contentDocument?.querySelector('video');
    const main = document.querySelector('video');
    return Boolean(helper && !helper.closest('.ad-showing') && !main.paused && !helper.paused && main.currentTime > 1 &&
      Math.abs(main.currentTime - helper.currentTime) < 0.5);`;
  await driver.wait(async () => driver.executeScript(synced), 40000).catch(async () => {
    const status = await driver.executeScript('return [...document.querySelector("[data-bl-panel]").shadowRoot.querySelectorAll("button, [role=status]")].map(n => n.textContent).join(" | ")');
    assert.fail('stereo did not resume after the ad: ' + status);
  });
});

// Two generated tones as files for the two-file player, set through the file inputs.
const LOAD_TONES = `
  const done = arguments[arguments.length - 1];
  const wav = (frequency, seconds) => {
    const rate = 22050, n = rate * seconds, view = new DataView(new ArrayBuffer(44 + n * 2));
    const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * frequency * i / rate) * 12000), true);
    return view.buffer;
  };
  [[440, 'low.wav'], [1760, 'high.wav']].forEach(([frequency, name], i) => {
    const input = document.querySelectorAll('.source input[type=file]')[i];
    const transfer = new DataTransfer();
    transfer.items.add(new File([wav(frequency, 4)], name, { type: 'audio/wav' }));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change'));
  });
  const wait = () => dualListeningPlayer.sources().every(s => Number.isFinite(s.duration)) ? done(true) : setTimeout(wait, 100);
  wait();
`;

test('the two-file player mixes A into the left ear and B into the right, and plays both', async () => {
  await openExtensionPage(`moz-extension://${UUID}/player/player.html`);
  await driver.wait(() => driver.executeScript('return document.body.dataset.ready === "true"'), 10000);
  // The interface follows the browser language (Firefox in CI has only its English UI).
  const [brand, uiLanguage] = await driver.executeScript('return [document.querySelector(".brand span").textContent, chrome.i18n.getUILanguage()]');
  assert.equal(brand, uiLanguage.startsWith('uk') ? 'Подвійне прослуховування' : 'Dual Listening', uiLanguage);
  assert.equal(await driver.executeAsyncScript(LOAD_TONES), true);
  const levels = await driver.executeAsyncScript(`
    const done = arguments[0];
    (async () => {
      const decoder = new OfflineAudioContext(2, 1, 44100);
      const files = [...document.querySelectorAll('.source input[type=file]')].map(input => input.files[0]);
      const buffers = await Promise.all(files.map(async file => decoder.decodeAudioData(await file.arrayBuffer())));
      const rendered = await dualListeningPlayer.renderMix(buffers, 0, 2);
      const level = (data, f) => { const k = 2 * Math.cos(2 * Math.PI * f / rendered.sampleRate); let a = 0, b = 0;
        for (const x of data) { const c = x + k * a - b; b = a; a = c; } return Math.sqrt(a * a + b * b - k * a * b) / data.length * 2; };
      return [0, 1].map(ch => [level(rendered.getChannelData(ch), 440), level(rendered.getChannelData(ch), 1760)]);
    })().then(done, error => done(String(error)));`);
  assert.ok(Array.isArray(levels), String(levels));
  const [[leftLow, leftHigh], [rightLow, rightHigh]] = levels;
  assert.ok(leftLow > 0.1 && leftHigh < 0.01 && rightHigh > 0.1 && rightLow < 0.01, JSON.stringify(levels));
  await driver.executeScript('dualListeningPlayer.play()');
  await driver.wait(() => driver.executeScript('return dualListeningPlayer.state.t > 1'), 10000);
  const sources = await driver.executeScript('return dualListeningPlayer.sources()');
  assert.ok(sources.every(source => !source.paused), JSON.stringify(sources));
  await driver.executeScript('dualListeningPlayer.pause()');
});
