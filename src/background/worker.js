let localeIndex;
async function loadInterface(locale) {
  localeIndex ??= fetch(chrome.runtime.getURL('data/ui-locales/index.json'))
    .then(response => response.json()).catch(error => { localeIndex = undefined; throw error; });
  const index = await localeIndex;
  const parsed = new Intl.Locale(locale);
  const language = parsed.language;
  const script = parsed.maximize().script;
  const candidates = [parsed.baseName.toLowerCase(), (language + '-' + script).toLowerCase(), language];
  const pack = candidates.find(code => Object.hasOwn(index, code));
  if (pack) {
    const response = await fetch(chrome.runtime.getURL('data/ui-locales/' + pack + '.json'));
    return {interfaceLocale:pack, interfacePack:await response.json(),
      interfaceCoverage:index[pack] === true ? 'full' : index[pack]};
  }
  const bundled = ['en','de','es','fr','it','ja','pl','ru','th','uk','zh'];
  return {interfaceLocale:bundled.includes(language) ? language : 'en'};
}
async function detectProfile(choice = 'auto') {
  choice = String(choice).replaceAll('_','-').toLowerCase();
  const profiles = await (await fetch(chrome.runtime.getURL('data/locale-profiles.json'))).json();
  let locale = chrome.i18n.getUILanguage();
  let source = 'Chrome';
  if (choice.startsWith('auto:')) {
    // Chosen language, region taken from the browser's languages when one of them matches.
    const base = choice.slice(5);
    const candidates = [chrome.i18n.getUILanguage(), ...(navigator.languages || [])]
      .map(tag => String(tag).replaceAll('_','-').toLowerCase()).filter(tag => tag.split('-')[0] === base);
    locale = candidates.find(tag => Object.hasOwn(profiles, tag)) || (Object.hasOwn(profiles, base) ? base :
      Object.keys(profiles).find(code => code.split('-')[0] === base) || base);
  } else if (choice !== 'auto' && Object.hasOwn(profiles, choice)) {
    locale = choice;
    source = 'вручну';
  }
  const parts = locale.toLowerCase().split('-');
  let pair;
  while (parts.length && !pair) {
    pair = profiles[parts.join('-')];
    parts.pop();
  }
  const base = locale.split('-')[0].toLowerCase();
  const [firstList, secondList] = pair || [[base === 'en' ? 'de' : 'en'], [base]];
  return {...await loadInterface(locale), locale, source, firstList, secondList, hintLanguage: secondList[0], secondLanguage: secondList[0],
    firstListMode:true, secondListMode:true, ukrainianSubtitles:false};
}

chrome.runtime.onMessage.addListener((request, sender, reply) => {
  if (request?.type !== 'language-profile') return;
  detectProfile(request.choice).then(reply, () => reply({}));
  return true;
});

// The toolbar button opens the two-file player; it links to the YouTube mode settings.
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL('player/player.html') }));

