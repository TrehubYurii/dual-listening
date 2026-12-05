import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromeStub, fetchStub, load, plain, readJson } from '../helpers/load.mjs';

const profiles = readJson('data/locale-profiles.json');

function worker(uiLanguage, languages = []) {
  const chrome = chromeStub({ uiLanguage });
  load(['background/worker.js'], { chrome, fetch: fetchStub, navigator: { languages }, Intl });
  return request => chrome.runtime.sendMessage({ type: 'language-profile', ...request }).then(plain);
}

test('auto profile follows the browser language', async () => {
  const profile = await worker('uk')({ choice: 'auto' });
  assert.equal(profile.locale, 'uk');
  assert.equal(profile.source, 'Chrome');
  assert.deepEqual([profile.firstList, profile.secondList], profiles.uk);
  assert.equal(profile.hintLanguage, 'uk');
});

test('a regional browser language falls back to its base profile', async () => {
  const profile = await worker('de-AT')({ choice: 'auto' });
  assert.deepEqual([profile.firstList, profile.secondList], profiles['de-at'] ?? profiles.de);
});

test('a chosen profile overrides the browser language', async () => {
  const profile = await worker('en-US')({ choice: 'fr' });
  assert.equal(profile.locale, 'fr');
  assert.equal(profile.source, 'вручну');
  assert.deepEqual([profile.firstList, profile.secondList], profiles.fr);
});

test('"auto:<language>" takes the region from the browser languages', async () => {
  const profile = await worker('en-US', ['en-US', 'pt-BR'])({ choice: 'auto:pt' });
  assert.equal(profile.locale, 'pt-br');
});

test('an interface pack is loaded for a language without built-in labels', async () => {
  const profile = await worker('agq')({ choice: 'auto' });
  assert.equal(profile.interfaceLocale, 'agq');
  assert.equal(typeof profile.interfacePack, 'object');
});

test('built-in interface languages need no pack', async () => {
  const profile = await worker('uk')({ choice: 'auto' });
  assert.equal(profile.interfaceLocale, 'uk');
  assert.equal(profile.interfacePack, undefined);
});

test('other messages are ignored', async () => {
  const chrome = chromeStub();
  load(['background/worker.js'], { chrome, fetch: fetchStub, navigator: {}, Intl });
  assert.equal(await chrome.runtime.sendMessage({ type: 'something-else' }), undefined);
});

test('the toolbar button opens the two-file player in a new tab', async () => {
  const chrome = chromeStub();
  load(['background/worker.js'], { chrome, fetch: fetchStub, navigator: {}, Intl });
  assert.equal(chrome.clicks.length, 1);
  await chrome.clicks[0]({ id: 1 });
  assert.deepEqual(plain(chrome.created), [{ url: 'ext://player/player.html' }]);
});
