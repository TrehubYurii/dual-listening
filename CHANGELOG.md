# Changelog / Історія змін

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

## 1.0.0
- New extension Dual Listening / Подвійне прослуховування, based on Bilingual Listening 3.10.2, which becomes its "Bilingual YouTube" mode. / Нове розширення на основі «Двомовного прослуховування» 3.10.2, яке стало його режимом «Двомовний YouTube».
- New "Two files" mode: the toolbar button opens a player for any two audio/video files or links, one per ear, on one clock: per-source volume, mute, solo, position, keep stereo, offset, own speed, video; master volume, balance, speed with pitch preservation, swap, mono, presets, loop and A–B loop, video layouts, keyboard shortcuts, drift correction, and export of the mix to stereo MP3. / Новий режим «Два файли»: кнопка розширення відкриває програвач двох довільних аудіо/відеофайлів чи посилань, кожен у своєму вусі, за одним годинником: гучність, без звуку, соло, положення, власне стерео, зсув, власна швидкість і відео для кожного джерела; загальна гучність, баланс, швидкість зі збереженням висоти, перестановка каналів, моно, готові варіанти, повтор і повтор A–B, розташування відео, клавіші, вирівнювання розходження і запис міксу в стерео-MP3.
- Authors: Claude & ChatGPT & Yurii Trehub. New extension ID and Firefox add-on ID; remove or turn off Bilingual Listening, otherwise YouTube shows two panels. / Автори: Claude & ChatGPT & Yurii Trehub. Новий ідентифікатор розширення й додатка Firefox; вимкніть або видаліть «Двомовне прослуховування», інакше на YouTube буде дві панелі.

## Bilingual Listening history / Історія «Двомовного прослуховування»


## 3.10.2
- When an ad blocker blocks YouTube's own requests, the panel is not shown; instead it asks to turn the blocker off for youtube.com (with a "Check again" button). / Якщо блокувальник реклами блокує запити самого YouTube, панель не показується; натомість з'являється прохання вимкнути його для youtube.com (з кнопкою «Перевірити ще раз»).
- Phone: the stopwatch icon in the speed row no longer covers the "−" button. / Телефон: значок секундоміра в рядку швидкості більше не налазить на кнопку «−».
- Release: waits up to 90 minutes for Mozilla to sign the Firefox add-on. / Реліз чекає на підпис Mozilla до 90 хвилин.

## 3.10.1
- Android (Firefox, m.youtube.com): stereo no longer gives up when the hidden second player waits for a tap. It is started on the next tap on the page and muted explicitly, and the panel asks for that tap. / Android: стерео більше не здається, коли прихований другий програвач чекає дотику; він запускається наступним дотиком до сторінки, примусово без звуку, а панель просить торкнутися.
- The hidden second player waits, muted, until the main video plays, also before the first play and after an ad; before, it could run ahead (with its subtitles, and audibly in Chrome). Ads in the second player are muted. / Прихований другий програвач чекає без звуку, доки не запуститься основне відео, також до першого запуску й після реклами; раніше він міг бігти наперед (разом із субтитрами, а в Chrome і зі звуком). Реклама в другому програвачі без звуку.
- Desktop site: the second track now plays in a hidden watch page from the start. YouTube refuses an embedded player inside youtube.com (error 152 - 4) for every video, so stereo on www.youtube.com could not start. / Сайт для комп'ютера: друга доріжка одразу грає в прихованій сторінці перегляду. YouTube відмовляє вбудованому програвачу всередині youtube.com (помилка 152 - 4) для всіх відео, тож стерео на www.youtube.com не запускалося.
- Videos whose owner disabled embedding (YouTube error 152): the extension notices the refusal (or an embed that loads nothing for 8 s) and takes the second track from a hidden watch page instead of waiting and failing. / Відео, які власник заборонив вбудовувати (помилка YouTube 152): розширення це помічає (або що вбудований програвач 8 с нічого не завантажує) й бере другу доріжку з прихованої сторінки перегляду, а не чекає й падає.
- If the hidden second player still does not start, it is shown under the panel so that it can be started with ▶, with technical details in the message. / Якщо прихований другий програвач так і не запускається, він з'являється під панеллю, щоб його можна було запустити кнопкою ▶, а повідомлення містить технічні подробиці.
- Firefox: stereo no longer stays paused after the start: a paused element gives no audio to capture there, so the second track is now captured once both videos play; this also fixes stereo after an ad in the second player. / Firefox: стерео більше не зависає на паузі на старті: там призупинене відео не віддає звук для захоплення, тож другу доріжку захоплюємо, коли обидва відео вже грають; це також лагодить стерео після реклами в другому програвачі.
- The "click the page" hint no longer names Chrome, and an unexpected error stays on screen with details. / Підказка «клацніть на сторінці» більше не згадує Chrome, а несподівана помилка лишається на екрані з подробицями.
- Mobile site: before the first play the panel says to start the video instead of showing a dead stereo button. / Мобільний сайт: до першого запуску панель просить запустити відео замість неактивної кнопки.
- Mobile site: the subtitles button works through the player (it said "Subtitles unavailable"), and subtitle files are read with YouTube's token, which plain caption links now lack. / Мобільний сайт: кнопка субтитрів працює через програвач (раніше писала «Субтитри недоступні»), а файли субтитрів читаються з токеном YouTube, без якого посилання тепер порожні.
- When stereo cannot find a source for the second track, the message stays on screen with technical details for a bug report (useful on phones, which have no console). / Якщо стерео не знаходить джерела другої доріжки, повідомлення лишається на екрані з технічними подробицями для звіту про помилку.

## 3.10.0
- Android: works in Firefox for Android 149+ on the mobile site m.youtube.com; finger-sized controls on touch screens; settings and guide fit a phone. / Android: працює у Firefox для Android 149+ на m.youtube.com; великі кнопки на сенсорних екранах; налаштування й інструкція вміщаються на телефоні.
- Release workflow can attach a Mozilla-signed .xpi. / Реліз може містити підписаний Mozilla .xpi.

## 3.9.0
- Firefox support (Firefox 149+): separate Firefox build; MP3 and SRT go to Downloads there. / Підтримка Firefox (149+): окрема збірка; MP3 і SRT зберігаються в «Завантаження».
- Extension icon. / Іконка розширення.
- Source moved to `src/` with a standard layout; build, lint, unit and browser tests, CI. / Код перенесено в `src/`; збірка, перевірки, тести, CI.
- Chrome Web Store package without the `key` field, store texts, screenshots and privacy policy. / Пакет для Chrome Web Store, тексти, знімки екрана й політика конфіденційності.

## 3.8.48
- Built-in user guide is bilingual: English on the left, Ukrainian on the right. / Вбудована інструкція двомовна: ліворуч англійська, праворуч українська.

## 3.8.47
- User guide built into the settings page (link "User guide"). / Інструкцію вбудовано в сторінку налаштувань.

## 3.8.46
- Extension description on chrome://extensions: English first, then the translation. / Опис розширення: спершу англійською, потім переклад.

## 3.8.45
- MP3 and SRT are saved together into one folder chosen once; existing files checked in that folder, one overwrite question. / MP3 і SRT зберігаються в одну папку, вибрану один раз; одне питання про перезапис.

## 3.8.44
- MP3 and SRT saved under the same name, with an overwrite prompt. / MP3 і SRT з однаковою назвою, із запитом про перезапис.

## 3.8.43
- Each YouTube tab keeps its own settings; panel state is no longer shared across tabs. / Кожна вкладка має власні налаштування.

## 3.8.42
- "Auto" removed from the localization list; "Auto" only in the language list and quick list. / «Авто» лише в першому списку й біля фільтра.

## 3.8.41
- "Auto" highlighted in green. / «Авто» виділено зеленим.

## 3.8.40
- "Auto" option added to the localization list (reverted in 3.8.42). / Пункт «Авто» в списку локалізацій (скасовано в 3.8.42).

## 3.8.39
- Language code shown at the end of every profile item. / Код мови в кінці кожного пункту.

## 3.8.38
- Built-in CLDR table of 312 language names; no item is shown as a bare code. / Вбудована таблиця назв 312 мов із CLDR.

## 3.8.37
- Full localization names instead of codes. / Повні назви локалізацій замість кодів.

## 3.8.36
- Description translated into 47 more rare languages. / Опис перекладено ще 47 рідкісними мовами.

## 3.8.35
- Description translated into Akan. / Опис перекладено мовою акан.

## 3.8.34
- Two-level profile selector: language, then its localizations. / Дворівневий вибір профілю: мова, потім локалізація.

## 3.8.33
- Extension description localized for 180 languages. / Опис перекладено для 180 мов.

## 3.8.32
- Albanian language names. / Назви мов албанською.

## 3.8.31
- Rare-language interface translations. / Переклади інтерфейсу рідкісними мовами.

## 3.8.30
- Interface translations reviewed and fixed. / Перевірено й виправлено переклади інтерфейсу.

## 3.8.29
- Only the in-browser MP3 recorder is kept; the native MP3 module is no longer needed. / Лишився тільки запис MP3 у браузері.

## 3.8.28
- Spaces around "+" and "*" kept in subtitles. / Пробіли навколо «+» і «*» у субтитрах.

## 3.8.27
- Fixed Ukrainian subtitles running one entry ahead of English in the SRT. / Виправлено зсув українських субтитрів у SRT.
