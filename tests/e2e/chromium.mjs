// Starts Chromium with the built extension and the YouTube stub. When the tests run
// under c8 (NODE_V8_COVERAGE is set), it also records which extension code the pages ran.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { respond, testHooks } from './youtube-stub.mjs';

export const EXTENSION = fileURLToPath(new URL('../../dist/chrome', import.meta.url));
export const EXTENSION_ID = 'jcjladfonpaigaaakpblgddmekehnmop'; // fixed by the "key" in the manifest
export const extensionUrl = path => `chrome-extension://${EXTENSION_ID}/${path}`;
const SRC = fileURLToPath(new URL('../../src/', import.meta.url));
const coverageDir = process.env.NODE_V8_COVERAGE;

// options: extra Playwright context options, e.g. a phone ({ viewport, isMobile, hasTouch, userAgent }).
export async function launch(options = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'bl-e2e-'));
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    locale: 'uk-UA',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`, '--lang=uk',
      '--autoplay-policy=no-user-gesture-required'],
    ...options
  });
  await context.route(/^https:\/\/(www|m)\.youtube\.com\//, route => route.fulfill(respond(route.request().url())));
  await context.addInitScript(testHooks);
  const pages = [];
  return {
    context,
    async worker() {
      return context.serviceWorkers()[0] ?? context.waitForEvent('serviceworker');
    },
    async storage(values) {
      const sw = await this.worker();
      if (values) await sw.evaluate(v => chrome.storage.local.set(v), values);
      return sw.evaluate(() => chrome.storage.local.get(null));
    },
    async clearStorage() {
      await (await this.worker()).evaluate(() => chrome.storage.local.clear());
    },
    async page() {
      const page = await context.newPage();
      if (coverageDir) {
        await page.coverage.startJSCoverage({ resetOnNavigation: false });
        pages.push(page);
        page.once('close', () => pages.splice(pages.indexOf(page), 1));
        const close = page.close.bind(page);
        page.close = async options => { await saveCoverage(page); return close(options); };
      }
      return page;
    },
    async close() {
      for (const page of [...pages]) await page.close();
      await context.close();
      rmSync(profile, { recursive: true, force: true });
    }
  };
}

// Extension files are copied unchanged from src/, so their coverage maps onto src/.
async function saveCoverage(page) {
  const prefix = `chrome-extension://${EXTENSION_ID}/`;
  const result = (await page.coverage.stopJSCoverage())
    .filter(entry => entry.url.startsWith(prefix) && !entry.url.includes('/vendor/'))
    .map(entry => ({ scriptId: entry.scriptId, url: pathToFileURL(SRC + entry.url.slice(prefix.length)).href, functions: entry.functions }));
  if (!result.length) return;
  mkdirSync(coverageDir, { recursive: true });
  writeFileSync(join(coverageDir, `coverage-e2e-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`), JSON.stringify({ result }));
}

// Settings that a page received from the extension (as the page scripts see them).
export function pageSettings(page) {
  return page.evaluate(() => new Promise(resolve => {
    document.addEventListener('bl-settings', event => resolve(JSON.parse(event.detail)), { once: true });
    document.dispatchEvent(new CustomEvent('bl-request-settings'));
  }));
}
