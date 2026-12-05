import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync } from 'node:zlib';
import { FIREFOX_MIN, GECKO_ID, chromeManifest, firefoxManifest } from '../../scripts/build.mjs';
import { zip } from '../../scripts/zip.mjs';
import { readJson } from '../helpers/load.mjs';

const manifest = readJson('manifest.json');

test('the Chrome build keeps the key so the extension ID stays the same', () => {
  assert.equal(chromeManifest(manifest).key, manifest.key);
});

test('the Chrome Web Store build has no key', () => {
  const store = chromeManifest(manifest, { store: true });
  assert.equal(store.key, undefined);
  assert.equal(store.version, manifest.version);
});

test('the Firefox build uses an event page and a Gecko ID', () => {
  const firefox = firefoxManifest(manifest);
  assert.equal(firefox.key, undefined);
  assert.equal(firefox.minimum_chrome_version, undefined);
  assert.deepEqual(firefox.background, { scripts: [manifest.background.service_worker] });
  assert.equal(firefox.browser_specific_settings.gecko.id, GECKO_ID);
  assert.equal(firefox.browser_specific_settings.gecko.strict_min_version, FIREFOX_MIN);
  assert.deepEqual(firefox.browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
  assert.deepEqual(firefox.content_scripts, manifest.content_scripts);
});

test('the Firefox build is marked for Firefox for Android', () => {
  const firefox = firefoxManifest(manifest);
  assert.deepEqual(firefox.browser_specific_settings.gecko_android, { strict_min_version: FIREFOX_MIN });
  assert.ok(manifest.content_scripts.every(script => script.matches.includes('https://m.youtube.com/*')), 'runs on the mobile site');
});

function unzip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let at = buffer.readUInt32LE(end + 16);
  const files = {};
  for (let i = 0; i < buffer.readUInt16LE(end + 10); i++) {
    const method = buffer.readUInt16LE(at + 10);
    const packed = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const extra = buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
    const name = buffer.toString('utf8', at + 46, at + 46 + nameLength);
    const local = buffer.readUInt32LE(at + 42);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const body = buffer.subarray(start, start + packed);
    files[name] = method === 8 ? inflateRawSync(body) : body;
    at += 46 + nameLength + extra;
  }
  return files;
}

test('zip archives round-trip, compressed and stored', () => {
  const text = Buffer.from('Двомовне прослуховування '.repeat(50));
  const tiny = Buffer.from('x');
  const files = unzip(zip([{ name: 'dir/текст.txt', data: text }, { name: 'a', data: tiny }]));
  assert.deepEqual(Object.keys(files), ['dir/текст.txt', 'a']);
  assert.ok(files['dir/текст.txt'].equals(text));
  assert.ok(files.a.equals(tiny));
});

test('the release waits long enough for Mozilla to sign the Firefox add-on', async () => {
  const { readFileSync } = await import('node:fs');
  const workflow = readFileSync(new URL('../../.github/workflows/release.yml', import.meta.url), 'utf8');
  const timeout = Number(workflow.match(/web-ext sign[^\n]*--approval-timeout=(\d+)/)?.[1]);
  // web-ext's default of 15 minutes was too short for 3.10.1.
  assert.ok(timeout >= 60 * 60 * 1000, `approval timeout ${timeout} ms`);
});
