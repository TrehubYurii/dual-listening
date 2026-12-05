import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { SRC, readJson } from '../helpers/load.mjs';

const index = readJson('data/ui-locales/index.json');
const profiles = readJson('data/locale-profiles.json');

test('every interface pack in the index exists and is valid JSON', () => {
  for (const [code, coverage] of Object.entries(index)) {
    assert.ok(coverage === true || typeof coverage === 'string', code);
    const pack = readJson(`data/ui-locales/${code}.json`);
    assert.equal(typeof pack, 'object', code);
  }
});

test('no interface pack is missing from the index', () => {
  const packs = readdirSync(SRC + 'data/ui-locales').filter(name => name.endsWith('.json') && name !== 'index.json');
  for (const name of packs) assert.ok(Object.hasOwn(index, name.slice(0, -5)), name);
});

test('pack values are strings, maps of language names or caption labels', () => {
  for (const code of Object.keys(index)) {
    for (const [key, value] of Object.entries(readJson(`data/ui-locales/${code}.json`))) {
      if (key === '$languages') {
        for (const [tag, name] of Object.entries(value)) assert.equal(typeof name, 'string', `${code} ${tag}`);
      } else {
        assert.equal(typeof value, 'string', `${code} ${key}`);
      }
    }
  }
});

test('locale profiles are lowercase tags with two non-empty language lists', () => {
  assert.ok(Object.keys(profiles).length > 1000);
  for (const [tag, pair] of Object.entries(profiles)) {
    assert.equal(tag, tag.toLowerCase(), tag);
    assert.equal(pair.length, 2, tag);
    for (const list of pair) {
      assert.ok(Array.isArray(list) && list.length > 0, tag);
      for (const language of list) assert.doesNotThrow(() => new Intl.Locale(language), `${tag}: ${language}`);
    }
  }
});

test('third-party data notices are shipped', () => {
  const notices = readdirSync(SRC + 'data/ui-locales/notices');
  for (const file of ['sources.txt', 'unicode.txt', 'mediawiki-gpl-2.txt', 'ooui.txt']) assert.ok(notices.includes(file), file);
  const vendor = readdirSync(SRC + 'vendor/lamejs');
  assert.ok(vendor.includes('LICENSE'));
});
