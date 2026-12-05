import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SRC, load } from '../helpers/load.mjs';

const { TEXT, language, text } = load(['player/strings.js']).dualListeningText;

test('Ukrainian and English have the same keys', () => {
  assert.deepEqual(Object.keys(TEXT.uk).sort(), Object.keys(TEXT.en).sort());
});

test('every key the player page uses exists', () => {
  const html = readFileSync(SRC + 'player/player.html', 'utf8');
  const js = readFileSync(SRC + 'player/player.js', 'utf8');
  const keys = new Set([
    ...[...html.matchAll(/data-t(?:-title|-label|-placeholder)?="([^"]+)"/g)].map(match => match[1]),
    ...[...js.matchAll(/\bt\('([A-Za-z]+)'/g)].map(match => match[1])
  ]);
  for (const key of keys) assert.ok(Object.hasOwn(TEXT.en, key), key);
});

test('language choice: Ukrainian for uk, English otherwise', () => {
  assert.equal(language(['uk-UA']), 'uk');
  assert.equal(language(['de-DE', 'uk']), 'uk');
  assert.equal(language(['fr']), 'en');
  assert.equal(language([undefined]), 'en');
});

test('placeholders are filled; unknown keys fall back', () => {
  assert.equal(text('uk', 'exporting', 42), 'Запис MP3… 42 %');
  assert.equal(text('xx', 'play'), 'Play');
  assert.equal(text('en', 'no-such-key'), 'no-such-key');
});
