<p align="center"><img src="src/icons/icon-128.png" width="96" height="96" alt=""></p>

<h1 align="center">Bilingual Listening</h1>

<p align="center">
  <a href="https://github.com/TrehubYurii/bilingual-listening/actions/workflows/ci.yml"><img src="https://github.com/TrehubYurii/bilingual-listening/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Chrome-116%2B-4285F4" alt="Chrome 116+">
  <img src="https://img.shields.io/badge/Firefox-149%2B-FF7139" alt="Firefox 149+">
  <img src="https://img.shields.io/badge/Android-Firefox%20149%2B-3DDC84" alt="Android: Firefox 149+">
</p>

<p align="center"><i>English below · <a href="#українська">Українська нижче</a></i></p>

Bilingual Listening is a browser extension that plays two audio tracks of the same YouTube
video at once: one in the left ear, the other in the right. For example, the original
English track on the left and the Ukrainian dub on the right.

![The panel under a YouTube video](docs/store/screenshots/1-panel-en.png)

## Features

- A separate audio track and volume for the left and right channels, with a channel swap.
- Bilingual subtitles: two lines under the video, one per language.
- Stereo MP3 recording in the browser, saved together with an SRT file in which each
  sentence is paired with its translation.
- Language profiles with priority lists ("Ed" mode picks the first available language).
- Interface in about 300 languages; each open tab keeps its own settings.
- No servers, no tracking, nothing else to install: everything runs locally
  ([privacy policy](PRIVACY.md)).

## Installation

Download the zip for your browser from the [latest release](https://github.com/TrehubYurii/bilingual-listening/releases/latest).

**Chrome, Edge and other Chromium browsers (116+)**

1. Unpack `bilingual-listening-X-chrome.zip` into a permanent folder of its own.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select that folder (the one that contains `manifest.json`).
4. Reload open YouTube tabs.

To update, replace the folder contents with the new version, click ↻ on the extension
card and reload YouTube. Settings are kept because the extension ID stays the same.

**Firefox (149+)**

Until the add-on is published on addons.mozilla.org, open `about:debugging#/runtime/this-firefox`,
click **Load Temporary Add-on** and select `bilingual-listening-X-firefox.zip`. A temporary
add-on is removed when Firefox closes. In Firefox, MP3 and SRT files go to the Downloads folder.

**Android:** use Firefox for Android 149+ on `m.youtube.com` (Chrome for Android has no extensions).
See [docs/android.md](docs/android.md).

## User guide

The full guide (English and Ukrainian side by side) is built into the extension: open its
settings and click **User guide**. Source: [`src/options/help.html`](src/options/help.html).

## Development

```sh
npm ci
npm run build      # dist/chrome, dist/firefox and three zips
npm run lint
npm test           # unit tests
npm run test:e2e   # Chromium end-to-end tests (npx playwright install chromium once)
```

During development load `src/` directly in Chrome. See [CONTRIBUTING.md](CONTRIBUTING.md)
for the project layout, Firefox testing and the release process, and
[docs/store/chrome-web-store.md](docs/store/chrome-web-store.md) for store publishing.

## Third-party components

- MP3 encoder [lamejs](https://github.com/zhuker/lamejs) (`@breezystack/lamejs` 1.2.7, unmodified),
  LGPL-3.0: [`src/vendor/lamejs/`](src/vendor/lamejs/).
- Interface translations and language names from Unicode CLDR, Wikidata, PanLex, Wiktionary,
  MediaWiki and OOUI: [`src/data/ui-locales/notices/`](src/data/ui-locales/notices/).

## License

[Apache License 2.0](LICENSE) for the extension's own code. `lame.js` keeps its LGPL-3.0
licence, and the translation data in `src/data/ui-locales/` keeps the licences listed in its notices.

---

## Українська

Bilingual Listening — розширення для браузера, яке грає дві аудіодоріжки одного відео
YouTube одночасно: одну в лівому навушнику, другу в правому. Наприклад, оригінальну
англійську ліворуч і український дубляж праворуч.

### Можливості

- Окрема аудіодоріжка й гучність для лівого та правого каналів, перестановка каналів.
- Двомовні субтитри: два рядки під відео, по одному на мову.
- Запис стерео-MP3 у браузері разом із файлом SRT, де кожне речення стоїть поруч зі своїм перекладом.
- Мовні профілі зі списками пріоритетів (режим «Ed» бере першу доступну мову).
- Інтерфейс приблизно 300 мовами; кожна відкрита вкладка має власні налаштування.
- Без серверів, стеження й додаткових програм: усе працює локально
  ([політика конфіденційності](PRIVACY.md)).

### Встановлення

Завантажте zip для свого браузера з [останнього релізу](https://github.com/TrehubYurii/bilingual-listening/releases/latest).

**Chrome, Edge та інші браузери на Chromium (116+)**

1. Розпакуйте `bilingual-listening-X-chrome.zip` в окрему постійну папку.
2. Відкрийте `chrome://extensions` і ввімкніть **Режим розробника** (праворуч угорі).
3. Натисніть **Завантажити розпаковане розширення** й виберіть цю папку (ту, де лежить `manifest.json`).
4. Перезавантажте відкриті вкладки YouTube.

Для оновлення замініть вміст папки новою версією, натисніть ↻ на картці розширення й
перезавантажте YouTube. Налаштування зберігаються, бо ID розширення не змінюється.

**Firefox (149+)**

Поки додаток не опубліковано на addons.mozilla.org, відкрийте `about:debugging#/runtime/this-firefox`,
натисніть **Тимчасово завантажити додаток** і виберіть `bilingual-listening-X-firefox.zip`.
Тимчасовий додаток зникає після закриття Firefox. У Firefox файли MP3 і SRT зберігаються в «Завантаження».

**Android:** Firefox для Android 149+ на `m.youtube.com` (Chrome для Android розширень не підтримує).
Див. [docs/android.md](docs/android.md).

### Інструкція

Повна інструкція (англійська й українська поруч) вбудована в розширення: відкрийте
налаштування й натисніть **Інструкція**.

### Розробка

Команди — у розділі *Development* вище, подробиці — у [CONTRIBUTING.md](CONTRIBUTING.md),
публікація в магазинах — у [docs/store/chrome-web-store.md](docs/store/chrome-web-store.md).

### Ліцензія

[Apache License 2.0](LICENSE) для власного коду розширення. `lame.js` лишається під
LGPL-3.0, а дані перекладів у `src/data/ui-locales/` — під ліцензіями з їхніх notices.
