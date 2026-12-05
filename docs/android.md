# Bilingual Listening on Android

*[Українська нижче](#українська)*

Chrome for Android does not run extensions, so on Android the extension works in
**Firefox for Android 149 or newer** on the mobile YouTube site (`m.youtube.com`).
Everything works as on the desktop: two audio tracks, bilingual subtitles, and MP3 + SRT
recording. Firefox has no folder picker, so both files are saved to **Downloads**.

## Install

Firefox for Android installs only add-ons signed by Mozilla.

**From addons.mozilla.org (once it is published there)**
1. In Firefox for Android open the menu (⋮) → **Extensions** → **Find more extensions**.
2. Search for *Bilingual Listening* and tap **Add to Firefox**.

**From a signed file (before it is listed, or for testing)**
1. Download the signed `dual-listening-X.xpi` (from the GitHub release) to the phone.
2. In Firefox open **Settings → About Firefox** and tap the Firefox logo 5 times quickly.
   The message *Debug menu enabled* appears.
3. Go back to **Settings** and tap **Install extension from file**. Choose the `.xpi` and confirm **Add**.

## Use

1. Open a video on `m.youtube.com` (the YouTube **app** cannot run extensions; use the website in Firefox).
2. Start the video first: the mobile player loads its audio tracks only after the first tap on play.
   Then the **Bilingual Listening** panel under the player can turn on stereo.
   If the panel asks to **press ▶ in the second player**, a second YouTube player appears under
   the panel: press its ▶ once. It hides again when it plays.
3. Settings: menu (⋮) → **Extensions** → **Bilingual Listening** → **Settings**.
   The user guide opens from there.

Tips: use headphones; if the panel is missing, pull down to reload the page. Turn off
"Request desktop site" only if the page looks wrong: both the desktop and mobile sites are supported.

## What the developer needs (signing on addons.mozilla.org)

1. A free **Mozilla account** and a sign-in to the [Developer Hub](https://addons.mozilla.org/developers/)
   (accept the developer agreement once).
2. Either way works:
   - **Listed (public on AMO, Android search included):** *Submit a New Add-on* → *On this site*
     → upload `dist/dual-listening-X-firefox.zip`. The manifest already has
     `browser_specific_settings.gecko_android`, which makes AMO offer it on Android.
     Use the texts and privacy policy from [store/chrome-web-store.md](store/chrome-web-store.md).
     Human review can take from a day to a few weeks.
   - **Unlisted (a signed file for yourself or testers, usually within minutes):** create API keys at
     <https://addons.mozilla.org/developers/addon/api/key/> and add them to this repository as
     Actions secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`. Every published GitHub release then
     attaches a signed `.xpi`. Locally: `npx web-ext sign --channel=unlisted --source-dir dist/firefox --api-key=… --api-secret=…`.
3. Each upload needs a new version number in `src/manifest.json`.

## Testing on a phone (developers)

Enable *Developer options → USB debugging* on the phone and *Settings → Remote debugging via USB*
in Firefox, connect it with a cable, then:

```sh
adb devices                       # note the device id
npm run android -- --adb-device <id>      # Firefox release: add --firefox-apk org.mozilla.firefox
```

`web-ext` installs a temporary copy (no signing needed) and reloads it on changes.
Inspect it from desktop Firefox at `about:debugging`.

Automated tests cover the mobile site on a phone-sized touch screen (Chromium emulation) and in
desktop Firefox; they do not run on a real Android device.

---

## Українська

Chrome для Android не підтримує розширень, тому на Android розширення працює у
**Firefox для Android 149 або новішому** на мобільному сайті YouTube (`m.youtube.com`).
Усе як на комп'ютері: дві аудіодоріжки, двомовні субтитри, запис MP3 + SRT.
У Firefox немає вибору папки, тому обидва файли зберігаються в **«Завантаження»**.

### Встановлення

Firefox для Android встановлює лише додатки, підписані Mozilla.

**З addons.mozilla.org (коли розширення там опублікують)**
1. У Firefox для Android відкрийте меню (⋮) → **Розширення** → **Знайти більше розширень**.
2. Знайдіть *Bilingual Listening* і натисніть **Додати до Firefox**.

**З підписаного файлу (до публікації або для перевірки)**
1. Завантажте на телефон підписаний `dual-listening-X.xpi` (з релізу на GitHub).
2. У Firefox відкрийте **Налаштування → Про Firefox** і швидко торкніться логотипа Firefox 5 разів.
   З'явиться повідомлення про ввімкнене меню налагодження.
3. Поверніться в **Налаштування** й виберіть **Встановити розширення з файлу**. Виберіть `.xpi` і підтвердьте **Додати**.

### Користування

1. Відкрийте відео на `m.youtube.com` у Firefox (застосунок YouTube розширень не підтримує).
2. Спершу запустіть відео: мобільний програвач завантажує аудіодоріжки лише після першого натискання відтворення.
   Тоді панель **Bilingual Listening** під програвачем зможе ввімкнути стерео.
   Якщо панель просить **натиснути ▶ у другому програвачі**, під панеллю з'явиться другий програвач YouTube:
   натисніть у ньому ▶ один раз. Коли він запуститься, знову сховається.
3. Налаштування: меню (⋮) → **Розширення** → **Bilingual Listening** → **Налаштування**. Звідти відкривається й інструкція.

Порада: слухайте в навушниках. Якщо панелі немає, оновіть сторінку.

### Що потрібно від розробника (підпис на addons.mozilla.org)

1. Безкоштовний **обліковий запис Mozilla** і вхід у [Developer Hub](https://addons.mozilla.org/developers/)
   (один раз прийняти угоду розробника).
2. Один із двох способів:
   - **Публічно на AMO (з пошуком на Android):** *Submit a New Add-on* → *On this site* →
     завантажити `dist/dual-listening-X-firefox.zip`. У маніфесті вже є `gecko_android`,
     тож AMO запропонує розширення й на Android. Перевірка триває від дня до кількох тижнів.
   - **Неопубліковано (підписаний файл для себе й тестувальників, зазвичай за кілька хвилин):** створіть
     API-ключі на <https://addons.mozilla.org/developers/addon/api/key/> і додайте їх у репозиторій як
     секрети Actions `AMO_JWT_ISSUER` і `AMO_JWT_SECRET`. Тоді кожен опублікований реліз на GitHub
     отримає підписаний `.xpi`.
3. Кожне завантаження потребує нового номера версії.
