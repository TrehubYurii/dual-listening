// The settings page and the user guide in Chromium (dist/chrome).
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { EXTENSION_ID, extensionUrl, launch } from './chromium.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
afterEach(() => browser.clearStorage());

async function settingsPage() {
  const page = await browser.page();
  await page.goto(extensionUrl('options/options.html'));
  await page.locator('#languageProfile:enabled').waitFor();
  return page;
}

async function storedProfile(expected) {
  let stored;
  for (let i = 0; i < 30; i++) {
    stored = (await browser.storage()).languageProfile;
    if (stored === expected) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return stored;
}

test('the extension loads with its fixed ID', async () => {
  assert.equal(new URL((await browser.worker()).url()).host, EXTENSION_ID);
});

test('the language list names every language, with its code at the end', async () => {
  const page = await settingsPage();
  const options = await page.locator('#languageProfile option').evaluateAll(list => list.map(o => [o.value, o.text]));
  assert.ok(options.length > 300, String(options.length));
  assert.equal(options[0][0], 'auto', 'Auto comes first');
  const bad = options.slice(1).filter(([code, text]) => !text.endsWith(' · ' + code) || text === code || text.startsWith(code + ' '));
  assert.deepEqual(bad, []);
  // Rare languages that used to show up as bare codes.
  for (const code of ['aa', 'ab', 'agq']) {
    const text = options.find(([value]) => value === code)[1];
    assert.ok(text.length > code.length + 3, `${code}: ${text}`);
  }
  const german = options.find(([value]) => value === 'de')[1];
  assert.match(german, /^німецька \/ German · Deutsch · de$/, 'Ukrainian name, English name, own name, code');
  await page.close();
});

test('"Auto" is green in the language list and in the quick list', async () => {
  const page = await settingsPage();
  const green = 'rgb(31, 122, 69)';
  assert.equal(await page.locator('#languageProfile').evaluate(select => getComputedStyle(select).color), green);
  assert.equal(await page.locator('#quickProfile option[value="auto"]').evaluate(o => getComputedStyle(o).color), green);
  await page.close();
});

test('a language with several localizations opens the second list, without "Auto"', async () => {
  const page = await settingsPage();
  await page.locator('#languageProfile').selectOption('en');
  const variant = page.locator('#localeProfile');
  await variant.waitFor({ state: 'visible' });
  const values = await variant.locator('option').evaluateAll(list => list.map(o => o.value));
  assert.equal(values[0], 'en', 'the language itself comes first');
  assert.ok(values.includes('en-gb') && values.length > 10, values.join(','));
  assert.ok(!values.includes('auto') && !values.some(value => value.startsWith('auto:')));
  assert.equal(await storedProfile('en'), 'en');

  await page.locator('#localeProfile:enabled').waitFor();
  await variant.selectOption('en-gb');
  assert.equal(await storedProfile('en-gb'), 'en-gb');
  await page.locator('#languageProfile:enabled').waitFor();
  assert.equal(await page.locator('#languageProfile').inputValue(), 'en');
  assert.equal(await variant.inputValue(), 'en-gb');
  await page.close();
});

test('a language with one localization hides the second list', async () => {
  const page = await settingsPage();
  const single = await page.evaluate(async () => {
    const profiles = await (await fetch(chrome.runtime.getURL('data/locale-profiles.json'))).json();
    const count = {};
    for (const code of Object.keys(profiles)) { const base = code.split('-')[0]; count[base] = (count[base] || 0) + 1; }
    return Object.keys(count).find(base => count[base] === 1 && profiles[base]);
  });
  await page.locator('#languageProfile').selectOption(single);
  assert.equal(await storedProfile(single), single);
  await page.locator('#languageProfile:enabled').waitFor();
  assert.equal(await page.locator('#localeProfile').isHidden(), true, single);
  await page.close();
});

test('choosing "Auto" again hides the second list', async () => {
  await browser.storage({ languageProfile: 'en-gb' });
  const page = await settingsPage();
  assert.equal(await page.locator('#localeProfile').isVisible(), true);
  await page.locator('#languageProfile').selectOption('auto');
  assert.equal(await storedProfile('auto'), 'auto');
  await page.locator('#languageProfile:enabled').waitFor();
  assert.equal(await page.locator('#localeProfile').isHidden(), true);
  await page.close();
});

test('a profile saved as "auto:de" by 3.8.40 becomes plain "de"', async () => {
  await browser.storage({ languageProfile: 'auto:de' });
  const page = await settingsPage();
  assert.equal(await storedProfile('de'), 'de');
  assert.equal(await page.locator('#languageProfile').inputValue(), 'de');
  await page.close();
});

test('the quick list offers Auto, Ukrainian, English and the chosen profile', async () => {
  await browser.storage({ languageProfile: 'fr' });
  const page = await settingsPage();
  const values = await page.locator('#quickProfile option').evaluateAll(list => list.map(o => o.value));
  for (const code of ['auto', 'uk', 'en', 'fr']) assert.ok(values.includes(code), `${code} in ${values}`);
  assert.equal(await page.locator('#quickProfile').inputValue(), 'fr');
  await page.close();
});

test('a checkbox is saved for the current profile only where it is a language setting', async () => {
  await browser.storage({ languageProfile: 'de' });
  const page = await settingsPage();
  await page.locator('#autoStereo:enabled').uncheck();
  let stored;
  for (let i = 0; i < 30 && stored?.autoStereo !== false; i++) {
    await page.waitForTimeout(100);
    stored = await browser.storage();
  }
  assert.equal(stored.autoStereo, false, 'autoStereo is global');
  await page.close();
});

async function waitStored(key, check) {
  let stored;
  for (let i = 0; i < 30; i++) {
    stored = (await browser.storage())[key];
    if (check(stored)) return stored;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return stored;
}

test('priority lists: move, remove and add languages, saved for the chosen profile', async () => {
  await browser.storage({ languageProfile: 'de' });
  const page = await settingsPage();
  const first = page.locator('main section').first();
  const names = () => first.locator('li span').allTextContents();
  const before = await names();
  assert.ok(before.length >= 3, before.join(', '));
  await first.locator('li').nth(1).getByRole('button', { name: /Підняти|Move up/ }).click();
  const moved = await names();
  assert.deepEqual(moved.slice(0, 2), [before[1], before[0]]);
  const list = await waitStored('profile.de.firstList', value => Array.isArray(value));
  assert.equal(list.length, before.length, 'saved under the profile, not globally');
  assert.equal((await browser.storage()).firstList, undefined);

  await first.locator('li').first().getByRole('button', { name: /Видалити|Remove/ }).click();
  assert.equal((await names()).length, before.length - 1);

  const input = first.locator('form input');
  await input.fill('ko');
  await first.locator('form button').click();
  const added = await names();
  assert.match(added.at(-1), /корейська|Korean/);
  assert.equal((await waitStored('profile.de.firstList', value => value?.includes('ko'))).at(-1), 'ko');

  await input.fill('ko');
  await first.locator('form button').click();
  await page.locator('#message', { hasText: /вже є|already/ }).waitFor();
  await input.fill('not a language');
  await first.locator('form button').click();
  await page.locator('#message', { hasText: /Введіть|Enter/ }).waitFor();
  await page.close();
});

test('the second language field accepts a name or a code', async () => {
  const page = await settingsPage();
  const field = page.locator('main section').nth(1).locator('label input[list]');
  await field.fill('pl');
  await field.dispatchEvent('change');
  assert.equal(await waitStored('secondLanguage', value => value === 'pl'), 'pl');
  await field.fill('nonsense words');
  await field.dispatchEvent('change');
  await page.locator('#message', { hasText: /Введіть|Enter/ }).waitFor();
  assert.match(await field.inputValue(), /польська|Polish/, 'the field goes back to the saved language');
  await page.close();
});

test('the settings page follows a profile chosen in another tab', async () => {
  const page = await settingsPage();
  await browser.storage({ languageProfile: 'fr' });
  await page.waitForFunction(() => document.querySelector('#languageProfile').value === 'fr');
  await page.close();
});

test('the user guide shows English on the left and Ukrainian on the right', async () => {
  const page = await settingsPage();
  await page.locator('#help').click();
  await page.waitForURL(/help\.html$/);
  const sections = page.locator('section.pair');
  assert.ok(await sections.count() >= 5);
  for (let i = 0; i < await sections.count(); i++) {
    const [en, uk] = [await sections.nth(i).locator('[lang=en]').boundingBox(), await sections.nth(i).locator('[lang=uk]').boundingBox()];
    assert.ok(en.x < uk.x, `section ${i}`);
  }
  await page.close();
});
