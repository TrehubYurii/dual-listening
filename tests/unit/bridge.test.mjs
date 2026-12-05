// The isolated-world bridge hands settings to the page once per page load.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromeStub, load } from '../helpers/load.mjs';

function page(storage) {
  const document = new EventTarget();
  document.documentElement = { dataset: {} };
  const published = [];
  document.addEventListener('bl-settings', event => published.push(JSON.parse(event.detail)));
  const chrome = chromeStub({ storage, onMessage: async () => ({ firstList: ['en'] }) });
  let watchers = 0;
  chrome.storage.onChanged.addListener = () => { watchers++; };
  load(['shared/profile-settings.js', 'content/bridge.js'], { document, chrome, CustomEvent, AbortController });
  const tick = () => new Promise(resolve => setTimeout(resolve, 10));
  return { document, published, tick, chrome, storage, watchers: () => watchers };
}

test('settings are published when read and again on request', async () => {
  const tab = page({ autoStereo: false });
  await tab.tick();
  assert.equal(tab.published.length, 1);
  assert.equal(tab.published[0].autoStereo, false);
  assert.deepEqual(tab.published[0].firstList, ['en']);
  tab.document.dispatchEvent(new Event('bl-request-settings'));
  assert.equal(tab.published.length, 2);
});

test('the page learns where the recording worklet is', () => {
  const tab = page({});
  assert.equal(tab.document.documentElement.dataset.blTapWorklet, 'ext://content/tap-worklet.js');
});

test('each tab keeps the settings it was opened with', async () => {
  const tab = page({ autoStereo: true });
  await tab.tick();
  await tab.chrome.storage.local.set({ autoStereo: false });
  tab.document.dispatchEvent(new Event('bl-request-settings'));
  assert.equal(tab.published.at(-1).autoStereo, true);
  assert.equal(tab.watchers(), 0, 'the bridge does not follow storage changes');
});

test('a reloaded extension stops the bridge quietly', async () => {
  const document = new EventTarget();
  document.documentElement = { dataset: {} };
  const chrome = chromeStub();
  chrome.runtime.getURL = () => { throw new Error('Extension context invalidated.'); };
  chrome.storage.local.get = async () => { throw new Error('Extension context invalidated.'); };
  assert.doesNotThrow(() => load(['shared/profile-settings.js', 'content/bridge.js'], { document, chrome, CustomEvent, AbortController }));
  await new Promise(resolve => setTimeout(resolve, 10));
});
