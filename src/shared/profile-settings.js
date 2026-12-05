/* exported profileStorageKey, readProfileSettings */
const languageKeys = ['firstList', 'secondList', 'firstListMode', 'secondListMode', 'secondLanguage', 'ukrainianSubtitles'];
function profileStorageKey(profile, key) {
  return profile !== 'auto' && languageKeys.includes(key) ? 'profile.' + profile + '.' + key : key;
}
async function readProfileSettings() {
  const stored = await chrome.storage.local.get(['languageProfile']);
  const choice = stored.languageProfile || 'auto';
  const keys = ['panelEnabled', 'autoStereo', ...languageKeys];
  const storageKeys = keys.map(key => profileStorageKey(choice, key));
  const [defaults, overrides] = await Promise.all([
    chrome.runtime?.sendMessage?.({type:'language-profile', choice}),
    chrome.storage.local.get(storageKeys)
  ]);
  const settings = {...defaults, languageProfile:choice};
  keys.forEach((key,i) => {
    if (Object.hasOwn(overrides,storageKeys[i])) settings[key] = overrides[storageKeys[i]];
  });
  return settings;
}
