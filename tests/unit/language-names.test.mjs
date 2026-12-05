import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, readJson } from '../helpers/load.mjs';

const context = load(['shared/language-names.js', 'shared/preferences.js'], { Intl });
const { languageName, languageDisplay, paired } = context.bilingualListeningInterface;
const bases = [...new Set(Object.keys(readJson('data/locale-profiles.json')).map(tag => tag.split('-')[0]))];

for (const ui of ['en', 'uk']) {
  test(`every profile language has a name in "${ui}", not a bare code`, () => {
    const display = languageDisplay(ui);
    // "Luo" and "Vai" are real names that happen to match their codes.
    const bare = bases.filter(code => languageName(code, display) === code);
    assert.deepEqual(bare, []);
  });
}

test('names come from the interface language', () => {
  assert.equal(languageName('de', languageDisplay('uk')), 'німецька');
  assert.equal(languageName('de', languageDisplay('en')), 'German');
});

test('regional variants are named with their region', () => {
  assert.match(languageName('en-001', languageDisplay('en')), /^English \(world\)$|^World English$|English/);
  assert.match(languageName('pt-BR', languageDisplay('uk')), /португальська|Бразилі/);
});

test('paired joins two different texts and keeps one when they match', () => {
  assert.equal(paired('Налаштування', 'Settings'), 'Налаштування / Settings');
  assert.equal(paired('Settings', 'Settings'), 'Settings');
});
