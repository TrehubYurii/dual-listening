<p align="center"><img src="src/icons/icon-128.png" width="96" height="96" alt=""></p>

<h1 align="center">Dual Listening · Подвійне прослуховування</h1>

<p align="center">
  <a href="https://github.com/TrehubYurii/dual-listening/actions/workflows/ci.yml"><img src="https://github.com/TrehubYurii/dual-listening/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License: Apache-2.0"></a>
  <img src="https://img.shields.io/badge/Chrome-116%2B-4285F4" alt="Chrome 116+">
  <img src="https://img.shields.io/badge/Firefox-149%2B-FF7139" alt="Firefox 149+">
  <img src="https://img.shields.io/badge/Android-Firefox%20149%2B-3DDC84" alt="Android: Firefox 149+">
</p>

<p align="center"><i>English below · <a href="#українська">Українська нижче</a></i></p>

Dual Listening is a browser extension that plays two sound sources at once, one in each
ear. It grew out of [Bilingual Listening](https://github.com/TrehubYurii/bilingual-listening),
which is now one of its two modes.

![The two-file player](docs/store/screenshots/4-player-en.png)

## Modes

**Two files.** Click the extension icon: a player opens. Choose any two audio or video files
(or direct links), press ▶, and A plays in the left ear and B in the right, on one shared clock.

- Per source: volume 0–200 %, mute, solo, position from left to right (equal-power pan),
  keep the file's own stereo or mix it to mono, offset (delay or skip, 0.1 s steps),
  own speed, video on/off, level meter.
- Mixer: master volume, balance, speed 0.25–4× with or without keeping the pitch,
  swap channels, mono output, presets (split, softly split, together, A main / B quiet, …).
- Playback: seek, ±5 s/±30 s, loop, A–B loop, keyboard shortcuts, video side by side,
  stacked, A only, B only or hidden, full screen; automatic drift correction.
- Export the mix (whole or A–B) to a stereo MP3, rendered offline with the same settings.

**Bilingual YouTube** (the former Bilingual Listening). On youtube.com and m.youtube.com:

![The panel under a YouTube video](docs/store/screenshots/1-panel-en.png)

- A separate audio track and volume for the left and right channels, with a channel swap.
- Bilingual subtitles: two lines under the video, one per language.
- Stereo MP3 recording in the browser, saved together with an SRT file in which each
  sentence is paired with its translation.
- Language profiles with priority lists ("Ed" mode picks the first available language).
- Interface in about 300 languages; each open tab keeps its own settings.

No servers, no tracking, nothing else to install: everything runs locally
([privacy policy](PRIVACY.md)). Authors: Claude & ChatGPT & Yurii Trehub.

## Installation

Download the zip for your browser from the [latest release](https://github.com/TrehubYurii/dual-listening/releases/latest).

**Chrome, Edge and other Chromium browsers (116+)**

1. Unpack `dual-listening-X-chrome.zip` into a permanent folder of its own.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select that folder (the one that contains `manifest.json`).
4. Reload open YouTube tabs. Click the extension icon for the two-file player.

To update, replace the folder contents with the new version, click ↻ on the extension
card and reload YouTube. Settings are kept because the extension ID stays the same.

**Firefox (149+)**

Until the add-on is published on addons.mozilla.org, open `about:debugging#/runtime/this-firefox`,
click **Load Temporary Add-on** and select `dual-listening-X-firefox.zip`. A temporary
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

Подвійне прослуховування — розширення для браузера, яке грає два джерела звуку одночасно,
кожне у своєму вусі. Воно виросло з [Двомовного прослуховування](https://github.com/TrehubYurii/bilingual-listening),
яке тепер є одним із двох його режимів.

### Режими

**Два файли.** Натисніть значок розширення: відкриється програвач. Виберіть будь-які два
аудіо- чи відеофайли (або прямі посилання), натисніть ▶, і A звучить у лівому вусі, а B — у правому,
за одним спільним годинником.

- Для кожного джерела: гучність 0–200 %, без звуку, соло, положення від лівого до правого
  (рівнопотужне панорамування), власне стерео файлу або зведення в моно, зсув (затримка чи пропуск,
  крок 0,1 с), власна швидкість, показ відео, індикатор рівня.
- Мікшер: загальна гучність, баланс, швидкість 0,25–4× зі збереженням висоти голосу чи без,
  перестановка каналів, моно, готові варіанти (розділено, м’яко розділено, разом, A головне / B тихо, …).
- Відтворення: позиція, ±5 с/±30 с, повтор, повтор A–B, клавіші, відео поруч, одне під одним,
  лише A, лише B або сховане, на весь екран; автоматичне вирівнювання розходження.
- Запис міксу (усього чи A–B) у стерео-MP3 з тими самими налаштуваннями.

**Двомовний YouTube** (колишнє «Двомовне прослуховування») на youtube.com і m.youtube.com:

- Окрема аудіодоріжка й гучність для лівого та правого каналів, перестановка каналів.
- Двомовні субтитри: два рядки під відео, по одному на мову.
- Запис стерео-MP3 у браузері разом із файлом SRT, де кожне речення стоїть поруч зі своїм перекладом.
- Мовні профілі зі списками пріоритетів (режим «Ed» бере першу доступну мову).
- Інтерфейс приблизно 300 мовами; кожна відкрита вкладка має власні налаштування.

Без серверів і стеження: усе працює локально ([політика конфіденційності](PRIVACY.md)).
Автори: Claude & ChatGPT & Yurii Trehub.

### Встановлення

Завантажте zip для свого браузера з [останнього релізу](https://github.com/TrehubYurii/dual-listening/releases/latest).

**Chrome, Edge та інші браузери на Chromium (116+)**

1. Розпакуйте `dual-listening-X-chrome.zip` в окрему постійну папку.
2. Відкрийте `chrome://extensions` і ввімкніть **Режим розробника** (праворуч угорі).
3. Натисніть **Завантажити розпаковане розширення** й виберіть цю папку (ту, де лежить `manifest.json`).
4. Перезавантажте відкриті вкладки YouTube.

Для оновлення замініть вміст папки новою версією, натисніть ↻ на картці розширення й
перезавантажте YouTube. Налаштування зберігаються, бо ID розширення не змінюється.

**Firefox (149+)**

Поки додаток не опубліковано на addons.mozilla.org, відкрийте `about:debugging#/runtime/this-firefox`,
натисніть **Тимчасово завантажити додаток** і виберіть `dual-listening-X-firefox.zip`.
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
