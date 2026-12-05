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
