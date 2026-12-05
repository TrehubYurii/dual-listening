# Chrome Web Store submission kit

Everything the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
asks for, ready to paste. Ukrainian text follows the English where the store allows a
translated listing.

## Package

Upload `dist/dual-listening-<version>-chrome-web-store.zip` (built by `npm run build`,
also attached to every GitHub release). It is the Chrome build without the `key` field,
which the store does not accept.

> The store gives the extension its own ID. Settings saved by a copy installed with
> **Load unpacked** do not carry over to the store copy; remove the unpacked copy after
> installing from the store.

## Store listing tab

| Field | Value |
| --- | --- |
| Name | Bilingual Listening (from `_locales`, translated automatically) |
| Summary | From `_locales/*/messages.json` → `description` (≤ 132 characters, checked by tests) |
| Category | Education |
| Language | English (add Ukrainian as a second listing language) |
| Icon | `src/icons/icon-128.png` (128 × 128) |
| Screenshots | `docs/store/screenshots/1-panel-en.png`, `2-settings-en.png`, `3-guide-en.png` (1280 × 800); `*-uk.png` for the Ukrainian listing |
| Small promo tile | `docs/store/screenshots/promo-small-440x280.png` |
| Marquee promo tile | `docs/store/screenshots/promo-marquee-1400x560.png` (optional) |
| Official URL / Homepage | <https://github.com/TrehubYurii/dual-listening> |
| Support URL | <https://github.com/TrehubYurii/dual-listening/issues> |

### Detailed description (English)

```text
Hear the original and the translation of a YouTube video at the same time: one audio track in the left ear, another in the right.

Many YouTube videos now have several audio tracks (original and dubbed versions). Bilingual Listening plays two of them together, so you can follow a video in a language you are learning while the language you know whispers in your other ear.

FEATURES
• Choose any audio track for the left and the right channel; swap channels with one click.
• Separate volume for each channel and playback speed control.
• Bilingual subtitles: the original and its translation, two lines under the video.
• "Ed" mode picks the first available language from your own priority list.
• Record what you hear as a stereo MP3 with an SRT file where each sentence is paired with its translation. Both are saved together into a folder you choose.
• Interface in about 300 languages; each tab keeps its own settings.
• Built-in user guide in English and Ukrainian.

PRIVACY
No account, no servers, no analytics, no ads. Everything happens locally in your browser. Settings stay on your device.

Open source (Apache 2.0): https://github.com/TrehubYurii/dual-listening
```

### Detailed description (Ukrainian)

```text
Слухайте оригінал і переклад відео YouTube одночасно: одна аудіодоріжка в лівому навушнику, інша — у правому.

Багато відео на YouTube мають кілька аудіодоріжок (оригінал і дубляж). Bilingual Listening відтворює дві з них разом: ви слухаєте мову, яку вивчаєте, а знайома мова підказує в іншому вусі.

МОЖЛИВОСТІ
• Будь-яка аудіодоріжка для лівого й правого каналу; перестановка каналів одним натисканням.
• Окрема гучність для кожного каналу й керування швидкістю.
• Двомовні субтитри: оригінал і переклад двома рядками під відео.
• Режим «Ed» вибирає першу доступну мову з вашого списку пріоритетів.
• Запис почутого у стерео-MP3 разом із файлом SRT, де кожне речення стоїть поруч із перекладом. Обидва файли зберігаються в одну вибрану папку.
• Інтерфейс приблизно 300 мовами; кожна вкладка має власні налаштування.
• Вбудована інструкція англійською та українською.

КОНФІДЕНЦІЙНІСТЬ
Без облікових записів, серверів, аналітики й реклами. Усе відбувається локально у браузері. Налаштування лишаються на вашому пристрої.

Відкритий код (Apache 2.0): https://github.com/TrehubYurii/dual-listening
```

## Privacy practices tab

**Single purpose**

```text
Play two audio tracks of the same YouTube video at once, one in each ear, with bilingual subtitles and an optional MP3 + SRT recording of what is played.
```

**Permission justification**

| Permission | Justification |
| --- | --- |
| `storage` | Saves the user's settings (language profile, language priority lists, panel and stereo options) locally. |
| Host access `https://www.youtube.com/*`, `https://m.youtube.com/*` (content scripts) | The extension adds its panel to YouTube watch pages (desktop and mobile site) and routes the video's audio tracks to the left and right channels. It runs on no other site. |

**Remote code:** No, I am not using remote code. All JavaScript, including the MP3 encoder
(`vendor/lamejs`), is in the package.

**Data usage:** tick nothing in "What user data do you plan to collect". Then certify all three statements:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** <https://github.com/TrehubYurii/dual-listening/blob/main/PRIVACY.md>

## Distribution tab

Public, all regions, free.

## Pre-submission checklist

- [ ] Developer account registered (one-time fee) and two-step verification on
- [ ] Contact e-mail verified in the dashboard's Account tab
- [ ] Repository is public, so the privacy policy and homepage links open for reviewers
- [ ] `src/manifest.json` and `package.json` versions bumped; `CHANGELOG.md` updated
- [ ] CI green on `main`; `npm run build` produced the `-chrome-web-store.zip`
- [ ] Tested by hand in a clean Chrome profile on a few real YouTube videos with several audio tracks
- [ ] Screenshots still match the current interface (`node scripts/screenshots.mjs en`)
- [ ] Listing, privacy tab and distribution tab filled as above
- [ ] Submit for review; reviews usually take from a few days to a few weeks

## Firefox Add-ons (addons.mozilla.org)

Upload `dist/dual-listening-<version>-firefox.zip` at
<https://addons.mozilla.org/developers/addon/submit/>. The same texts, screenshots and
privacy policy apply. The Firefox build:

- needs Firefox 149 or newer (`HTMLMediaElement.captureStream()` without a prefix);
- declares `data_collection_permissions: none`, matching the privacy policy;
- has the add-on ID `bilingual-listening@trehubyurii.github.io` (keep it for all versions);
- is marked for Firefox for Android (`gecko_android`), see [android.md](android.md);
- passes `npx web-ext lint`;
- saves MP3 and SRT through the browser's downloads, because Firefox has no folder picker.

Mozilla reviewers may ask for the source code: the package is the unminified source, except
`vendor/lamejs/lame.js`, which is the unmodified build of
[`@breezystack/lamejs` 1.2.7](https://www.npmjs.com/package/@breezystack/lamejs).
