import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { SRC, readJson } from '../helpers/load.mjs';

const manifest = readJson('manifest.json');
const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

test('manifest is Manifest V3 with a valid version that matches package.json', () => {
  assert.equal(manifest.manifest_version, 3);
  assert.match(manifest.version, /^\d+(\.\d+){0,3}$/);
  assert.equal(pkg.version, manifest.version, 'bump package.json together with src/manifest.json');
});

test('every file the manifest refers to exists', () => {
  const paths = [
    ...manifest.content_scripts.flatMap(script => script.js),
    ...manifest.web_accessible_resources.flatMap(entry => entry.resources),
    manifest.background.service_worker,
    manifest.options_ui.page,
    ...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon)
  ];
  for (const path of paths) assert.ok(existsSync(SRC + path), path);
});

test('icons are PNG files of the declared size', () => {
  for (const [size, path] of Object.entries(manifest.icons)) {
    const png = readFileSync(SRC + path);
    assert.equal(png.toString('latin1', 1, 4), 'PNG', path);
    assert.equal(png.readUInt32BE(16), Number(size), path + ' width');
    assert.equal(png.readUInt32BE(20), Number(size), path + ' height');
  }
  assert.ok(manifest.icons['128'], 'stores require a 128x128 icon');
});

test('asks only for the permissions it uses', () => {
  assert.deepEqual(manifest.permissions, ['storage']);
  assert.equal(manifest.host_permissions, undefined);
  const youtube = ['https://www.youtube.com/*', 'https://m.youtube.com/*'];
  for (const script of manifest.content_scripts) assert.deepEqual(script.matches, youtube);
  for (const entry of manifest.web_accessible_resources) assert.deepEqual(entry.matches, youtube);
});

test('page-world scripts load before the scripts that use them', () => {
  const main = manifest.content_scripts.find(script => script.world === 'MAIN').js;
  const order = name => main.findIndex(path => path.endsWith(name));
  assert.ok(order('language-names.js') < order('preferences.js'));
  assert.ok(order('lame.js') < order('mp3-export.js'));
  assert.ok(order('mp3-export.js') < order('stereo.js'));
  const isolated = manifest.content_scripts.find(script => !script.world).js;
  assert.ok(isolated.indexOf('shared/profile-settings.js') < isolated.indexOf('content/bridge.js'));
});

test('every Chrome locale has a name and a description within store limits', () => {
  const locales = readdirSync(SRC + '_locales');
  assert.ok(locales.includes(manifest.default_locale));
  for (const locale of locales) {
    const messages = readJson(`_locales/${locale}/messages.json`);
    const description = messages.description?.message;
    assert.ok(description, locale + ': description');
    assert.ok(description.length <= 132, `${locale}: description is ${description.length} characters (max 132)`);
    assert.ok(messages.optionsTitle?.message, locale + ': optionsTitle');
  }
});

test('translated descriptions put English first unless both together exceed 132 characters', () => {
  const english = readJson('_locales/en/messages.json').description.message;
  for (const locale of readdirSync(SRC + '_locales')) {
    if (locale.startsWith('en')) continue;
    const text = readJson(`_locales/${locale}/messages.json`).description.message;
    if (text.startsWith(english)) assert.ok(text.startsWith(english + ' / '), locale);
    else assert.ok(english.length + 3 + text.length > 132, `${locale}: "${english} / ${text}" would fit`);
  }
});

test('the two-file player page and its scripts exist', () => {
  const html = readFileSync(SRC + 'player/player.html', 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => new URL(match[1], 'file:///x/player/').pathname.slice(3));
  assert.deepEqual(scripts, ['vendor/lamejs/lame.js', 'shared/dual-mix.js', 'player/strings.js', 'player/player.js']);
  for (const path of scripts) assert.ok(existsSync(SRC + path), path);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, 'extension pages allow no inline scripts');
});

test('the author is Claude & ChatGPT & Yurii Trehub', () => {
  assert.equal(manifest.author, 'Claude & ChatGPT & Yurii Trehub');
  assert.equal(manifest.name, 'Dual Listening');
  for (const page of ['options/options.html', 'player/player.html']) {
    assert.match(readFileSync(SRC + page, 'utf8'), /Claude &amp; ChatGPT &amp; Yurii Trehub/, page);
  }
});
