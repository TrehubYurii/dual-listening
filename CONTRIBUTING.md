# Contributing

Thank you for helping. Bug reports, translations and pull requests are welcome.
Issues and pull requests may be written in English or Ukrainian.

## Reporting bugs and ideas

Use the [issue forms](https://github.com/TrehubYurii/dual-listening/issues/new/choose).
For a bug, give the extension version (`chrome://extensions`), the browser and its version,
a link to the YouTube video and what you expected. Security problems go through
[SECURITY.md](SECURITY.md), not issues.

## Development setup

Requirements: Node.js 22+, Chrome or Chromium 116+, Firefox 149+ (for the Firefox build).

```sh
npm ci
npm run build        # dist/chrome, dist/firefox and the zips
npm run lint         # ESLint
npm test             # unit tests
npm run test:e2e     # end-to-end tests in Chromium (npx playwright install chromium once)
npm run test:e2e:firefox   # end-to-end tests in Firefox (see tests/e2e/firefox.test.mjs)
npm run coverage     # unit + Chromium tests with a coverage report in coverage/ (CI fails below 75% of lines)
```

Load the extension while you work:

- **Chrome:** `chrome://extensions` → Developer mode → **Load unpacked** → select `src/`
  (or `dist/chrome/`). After a change, click ↻ on the extension card and reload YouTube.
- **Firefox:** `npm run build`, then `about:debugging#/runtime/this-firefox` →
  **Load Temporary Add-on** → `dist/firefox/manifest.json`.

## Project layout

| Path | What it is |
| --- | --- |
| `src/manifest.json` | Chrome manifest; the Firefox one is derived from it by `scripts/build.mjs` |
| `src/background/` | Service worker (Chrome) / event page (Firefox): language profiles |
| `src/content/` | Scripts on YouTube pages: panel and stereo (`stereo.js`), MP3/SRT export, page bridge |
| `src/shared/` | Code used by both the page scripts and the settings page |
| `src/options/` | Settings page and built-in user guide |
| `src/data/` | Language profiles and interface translations (`ui-locales/`) |
| `src/_locales/` | Browser-level strings (name and store description) |
| `src/vendor/` | Third-party code, unmodified, with its licence |
| `scripts/` | Build and zip tools |
| `tests/unit/`, `tests/e2e/` | Unit tests (`node:test`) and browser tests against a YouTube stub |
| `docs/` | Store listing, screenshots and release notes |

`src/_locales/` must keep that exact name: browsers look for it. Interface translations
for about 300 languages live in `src/data/ui-locales/` because browsers support far fewer
locales in `_locales`.

## Pull requests

1. Branch from `main` and keep each pull request to one change.
2. Run `npm run lint`, `npm test` and, for changes on YouTube pages, `npm run test:e2e`.
3. Add a test when you fix a bug or add behaviour that can be tested.
4. User-visible changes go into [CHANGELOG.md](CHANGELOG.md) under *Unreleased*.
5. Code, comments and commit messages are in English; interface text needs Ukrainian and English.

## Releasing

1. Bump the version in `src/manifest.json` and `package.json` (a test checks they match).
2. Move *Unreleased* in `CHANGELOG.md` under the new version.
3. Publish a GitHub release with the tag `v<version>`. The *Release* workflow attaches the
   Chrome, Chrome Web Store and Firefox zips.

By contributing you agree that your contribution is licensed under the [Apache License 2.0](LICENSE).
