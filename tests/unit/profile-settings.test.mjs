import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromeStub, load, plain } from '../helpers/load.mjs';

const defaults = { firstList: ['en'], secondList: ['uk'], autoStereo: true };

function settings(storage) {
  const chrome = chromeStub({ storage, onMessage: async request => ({ ...defaults, asked: request.choice }) });
  return load(['shared/profile-settings.js'], { chrome });
}

test('language keys are stored per profile, other keys globally', () => {
  const { profileStorageKey } = settings({});
  assert.equal(profileStorageKey('auto', 'firstList'), 'firstList');
  assert.equal(profileStorageKey('de', 'firstList'), 'profile.de.firstList');
  assert.equal(profileStorageKey('de', 'autoStereo'), 'autoStereo');
});

test('stored values of the chosen profile override its defaults', async () => {
  const { readProfileSettings } = settings({
    languageProfile: 'de', 'profile.de.firstList': ['fr'], firstList: ['ignored'], autoStereo: false
  });
  const result = plain(await readProfileSettings());
  assert.equal(result.asked, 'de');
  assert.equal(result.languageProfile, 'de');
  assert.deepEqual(result.firstList, ['fr']);
  assert.deepEqual(result.secondList, ['uk']);
  assert.equal(result.autoStereo, false);
});

test('without a stored profile the automatic one is used', async () => {
  const { readProfileSettings } = settings({});
  const result = plain(await readProfileSettings());
  assert.equal(result.languageProfile, 'auto');
  assert.deepEqual(result.firstList, ['en']);
});
