import js from '@eslint/js';
import globals from 'globals';

const extensionGlobals = {
  ...globals.browser,
  ...globals.webextensions,
  // Shared between the extension's own scripts through globalThis.
  bilingualLanguageNames: 'readonly',
  bilingualListeningDefaults: 'readonly',
  bilingualListeningInterface: 'readonly',
  bilingualTrackLabels: 'readonly',
  bilingualMp3Export: 'readonly',
  dualListeningMix: 'readonly',
  dualListeningText: 'readonly',
  lamejs: 'readonly'
};

export default [
  { ignores: ['dist/', 'node_modules/', 'src/vendor/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: extensionGlobals },
    rules: { 'no-empty': ['error', { allowEmptyCatch: true }] }
  },
  {
    // shared/profile-settings.js is loaded before these scripts.
    files: ['src/content/bridge.js', 'src/options/options.js'],
    languageOptions: { globals: { readProfileSettings: 'readonly', profileStorageKey: 'readonly' } }
  },
  {
    files: ['src/content/tap-worklet.js'],
    languageOptions: { globals: { ...globals.audioWorklet } }
  },
  {
    // Callbacks run inside the browser.
    files: ['tests/e2e/**/*.mjs', 'scripts/screenshots.mjs'],
    languageOptions: { globals: { ...globals.browser, ...globals.webextensions } }
  },
  {
    files: ['scripts/**/*.mjs', 'tests/**/*.mjs', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node } }
  }
];
