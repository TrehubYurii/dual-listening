// Builds the extension for Chrome and Firefox from src/.
//
//   dist/chrome/                                  unpacked Chrome build ("Load unpacked")
//   dist/firefox/                                 unpacked Firefox build (about:debugging)
//   dist/dual-listening-<v>-chrome.zip       Chrome build for manual install (keeps the extension ID)
//   dist/dual-listening-<v>-chrome-web-store.zip  upload to the Chrome Web Store (no "key")
//   dist/dual-listening-<v>-firefox.zip      upload to addons.mozilla.org (desktop and Android)
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zip } from './zip.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
export const GECKO_ID = 'dual-listening@trehubyurii.github.io';
export const FIREFOX_MIN = '149.0'; // first release with unprefixed HTMLMediaElement.captureStream()

export function chromeManifest(manifest, { store = false } = {}) {
  const out = structuredClone(manifest);
  if (store) delete out.key; // the Chrome Web Store assigns its own key
  return out;
}

export function firefoxManifest(manifest) {
  const out = structuredClone(manifest);
  delete out.key;
  delete out.minimum_chrome_version;
  out.background = { scripts: [manifest.background.service_worker] };
  out.browser_specific_settings = {
    gecko: {
      id: GECKO_ID,
      strict_min_version: FIREFOX_MIN,
      data_collection_permissions: { required: ['none'] }
    },
    // Firefox for Android: the same build, from the same minimum version.
    gecko_android: { strict_min_version: FIREFOX_MIN }
  };
  return out;
}

function files(dir) {
  return readdirSync(dir).sort().flatMap(name => {
    const path = join(dir, name);
    if (name === '.DS_Store') return [];
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

function write(target, manifest) {
  const out = join(dist, target);
  rmSync(out, { recursive: true, force: true });
  cpSync(src, out, { recursive: true });
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return out;
}

function pack(dir, manifest, name) {
  const entries = files(dir).map(path => ({
    name: relative(dir, path).split(sep).join('/'),
    data: relative(dir, path) === 'manifest.json'
      ? Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
      : readFileSync(path)
  }));
  const file = join(dist, name);
  writeFileSync(file, zip(entries));
  return file;
}

export function build() {
  const manifest = JSON.parse(readFileSync(join(src, 'manifest.json'), 'utf8'));
  const v = manifest.version;
  mkdirSync(dist, { recursive: true });
  const chrome = write('chrome', chromeManifest(manifest));
  const firefox = write('firefox', firefoxManifest(manifest));
  return [
    pack(chrome, chromeManifest(manifest), `dual-listening-${v}-chrome.zip`),
    pack(chrome, chromeManifest(manifest, { store: true }), `dual-listening-${v}-chrome-web-store.zip`),
    pack(firefox, firefoxManifest(manifest), `dual-listening-${v}-firefox.zip`)
  ];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const file of build()) console.log(relative(root, file));
}
