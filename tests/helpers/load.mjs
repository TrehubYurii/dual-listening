// Loads the extension's plain browser scripts into a fresh VM context, the way the
// browser does: in order, sharing one global object.
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SRC = fileURLToPath(new URL('../../src/', import.meta.url));

export function readJson(path) {
  return JSON.parse(readFileSync(SRC + path, 'utf8'));
}

export function load(scripts, globals = {}) {
  const context = createContext({ console, URL, TextEncoder, TextDecoder, setTimeout, clearTimeout, structuredClone, ...globals });
  context.globalThis = context;
  for (const script of scripts) runInContext(readFileSync(SRC + script, 'utf8'), context, { filename: pathToFileURL(SRC + script).href });
  return context;
}

// Values created inside the VM have that context's prototypes; compare them as plain data.
export const plain = value => JSON.parse(JSON.stringify(value));

// A chrome.* stub that serves extension files from src/.
export function chromeStub({ uiLanguage = 'en', storage = {}, onMessage } = {}) {
  const listeners = [];
  const clicks = [];
  const created = [];
  return {
    clicks, created,
    tabs: { create: async properties => { created.push(properties); return { id: created.length }; } },
    runtime: {
      getURL: path => 'ext://' + path,
      onMessage: { addListener: fn => listeners.push(fn) },
      sendMessage: async request => onMessage ? onMessage(request) : new Promise(resolve => {
        for (const listener of listeners) if (listener(request, {}, resolve) === true) return;
        resolve(undefined);
      }),
      openOptionsPage() {}
    },
    action: { onClicked: { addListener: fn => clicks.push(fn) } },
    i18n: { getUILanguage: () => uiLanguage },
    storage: {
      local: {
        async get(keys) {
          const out = {};
          for (const key of [keys].flat()) if (Object.hasOwn(storage, key)) out[key] = storage[key];
          return out;
        },
        async set(values) { Object.assign(storage, values); }
      },
      onChanged: { addListener() {} }
    }
  };
}

export async function fetchStub(url) {
  const path = String(url).replace(/^ext:\/\//, '');
  const text = readFileSync(SRC + path, 'utf8');
  return { ok: true, json: async () => JSON.parse(text), text: async () => text };
}
