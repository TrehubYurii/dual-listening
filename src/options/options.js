const template = document.querySelector('#settings').cloneNode(true);
const profilesPromise = fetch(chrome.runtime.getURL('data/locale-profiles.json')).then(response => response.json());
let revision = 0;
let current;
let savingProfile;
async function refresh() {
  const ticket = ++revision;
  const settings = {...globalThis.bilingualListeningDefaults, ...await readProfileSettings()};
  if (ticket !== revision) return;
  const view = template.cloneNode(true);
  const {languageDisplay, displayText, captionTitle, paired, englishNames, languageName} = globalThis.bilingualListeningInterface;
  const locale = settings.locale || chrome.i18n.getUILanguage();
  const ui = key => displayText(key, settings);
  for (const element of view.querySelectorAll('header,h1,h2,p,label')) {
    for (const node of element.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
      const key = node.textContent.trim();
      const label = key.startsWith('Українські субтитри ')
        ? captionTitle(settings, 'у другому рядку за замовчуванням') : ui(key);
      node.textContent = node.textContent.replace(key,label);
    }
  }
  view.querySelector('#help').textContent = ui('Інструкція');
  view.querySelector('#modeFiles').textContent = ui('Два файли');
  view.querySelector('#modeYoutube').textContent = ui('Bilingual Listening');
  view.querySelector('#description').textContent = ui('Окремі аудіодоріжки YouTube для лівого й правого каналів.');
  const display = languageDisplay(locale);
  const nameOf = code => paired(languageName(code, display, settings.interfacePack), languageName(code, englishNames));
  const names = new Map();
  const catalog = view.querySelector('datalist');
  // ISO two-letter languages supported by the browser's localization data.
  for (let a = 97; a <= 122; a++) for (let b = 97; b <= 122; b++) {
    const code = String.fromCharCode(a,b);
    const label = settings.interfacePack?.$languages?.[code] || display.of(code);
    if (label) names.set(label.toLocaleLowerCase(locale), code);
  }
  for (const [code,label] of Object.entries(settings.interfacePack?.$languages || {})) {
    names.set(label.toLocaleLowerCase(locale),code);
  }
  for (const code of [...new Set(names.values())].sort((a,b) => nameOf(a).localeCompare(nameOf(b), locale))) {
    const label = nameOf(code);
    names.set(label.toLocaleLowerCase(locale), code);
    names.set(languageName(code, englishNames).toLocaleLowerCase(locale), code);
    catalog.append(new Option(label));
  }
  function language(input) {
    const value = input.trim().toLocaleLowerCase(locale);
    if (names.has(value)) return names.get(value);
    try {
      const tag = Intl.getCanonicalLocales(value)[0];
      return tag && (settings.interfacePack?.$languages?.[tag.toLowerCase()] || display.of(tag)) ? tag.toLowerCase() : null;
    } catch { return null; }
  }
  const profiles = await profilesPromise;

  const selector = view.querySelector('#languageProfile');
  const variant = view.querySelector('#localeProfile');
  const baseOf = code => { if (code.startsWith('auto:')) return code.slice(5); try { return new Intl.Locale(code).language.toLowerCase(); } catch { return code.split('-')[0]; } };
  // Full name first, the language code at the very end.
  const codeOf = code => { try { return Intl.getCanonicalLocales(code)[0]; } catch { return code; } };
  const choices = Object.keys(profiles).map(code => {
    let label = code;
    try { label = nameOf(code); } catch {}
    return new Option(label + ' · ' + codeOf(code), code);
  });
  const available = new Map(choices.map(opt => [opt.value, opt]));
  available.set('auto', new Option(ui('Авто'), 'auto'));
  // First level: languages; second level: the localizations of the chosen language.
  const families = new Map();
  for (const opt of choices) {
    const base = baseOf(opt.value);
    if (!families.has(base)) families.set(base, []);
    families.get(base).push(opt);
  }
  // Language name in the interface language and in English, plus the language's own name.
  const familyLabel = base => {
    let label = base;
    try { label = nameOf(base); } catch {}
    const self = globalThis.bilingualLanguageNames?.[base]?.self;
    const named = self && !label.toLocaleLowerCase().split(' / ').includes(self.toLocaleLowerCase()) ? label + ' · ' + self : label;
    return named + ' · ' + base;
  };
  selector.options[0].text = ui('Авто');
  selector.append(...[...families.keys()].map(base => new Option(familyLabel(base), base))
    .sort((a,b) => a.text.localeCompare(b.text, locale)));
  variant.setAttribute('aria-label', ui('Локалізація'));
  function showVariants(choice) {
    const base = choice === 'auto' ? null : baseOf(choice);
    const members = base ? families.get(base) || [] : [];
    selector.value = base || 'auto';
    // The bare language code (for example "en") comes first, then regional localizations.
    const ordered = [...members].sort((a,b) => (a.value === base ? -1 : b.value === base ? 1 : a.text.localeCompare(b.text, locale)));
    variant.replaceChildren(...ordered.map(opt => opt.cloneNode(true)));
    variant.value = choice;
    variant.hidden = members.length < 2;
  }
  function rebuildQuick(selected) {
    const codes = new Set(['auto']);
    for (const language of ['uk','en',...settings.firstList,...settings.secondList]) {
      const tag = language.toLowerCase().replaceAll('_', '-');
      if (available.has(tag)) codes.add(tag);
      else {
        const base = tag.split('-')[0];
        const match = available.has(base) ? base : choices.find(opt => opt.value.startsWith(base + '-'))?.value;
        if (match) codes.add(match);
      }
    }
    if (available.has(selected)) codes.add(selected);
    quick.replaceChildren(...Array.from(codes, code => available.get(code).cloneNode(true)));
    quick.value = selected;
  }
  const quick = view.querySelector('#quickProfile');
  quick.setAttribute('aria-label', ui('Мовні пріоритети'));
  // 3.8.40 could save "Auto" inside a language (auto:de); it now means the language itself.
  if (settings.languageProfile.startsWith('auto:')) {
    const base = settings.languageProfile.slice(5);
    const members = families.get(base) || [];
    const migrated = members.find(opt => opt.value === base)?.value || members[0]?.value || 'auto';
    savingProfile = migrated;
    try { await chrome.storage.local.set({languageProfile:migrated}); } finally { savingProfile = undefined; }
    return refresh();
  }
  showVariants(settings.languageProfile);
  rebuildQuick(settings.languageProfile);
  quick.disabled = variant.disabled = selector.disabled = false;
  async function changeProfile(event) {
    let choice = event.target.value;
    if (event.target === selector && choice !== 'auto') {
      const members = families.get(choice) || [];
      choice = members.find(opt => opt.value === choice)?.value || members[0]?.value || 'auto';
    }
    showVariants(choice);
    rebuildQuick(choice);
    quick.disabled = variant.disabled = selector.disabled = true;
    try {
      savingProfile = choice;
      await chrome.storage.local.set({languageProfile:savingProfile});
      await refresh();
    } catch {
      showVariants(settings.languageProfile);
      rebuildQuick(settings.languageProfile);
      quick.disabled = variant.disabled = selector.disabled = false;
      message.textContent = ui('Не вдалося зберегти мовний профіль.');
    } finally {
      savingProfile = undefined;
    }
  }
  // The closed list is green too while "Auto" is chosen.
  const markAuto = () => { for (const list of [selector, variant, quick]) list.classList.toggle('auto', list.value === 'auto'); };
  markAuto();
  for (const list of [selector, variant, quick]) list.addEventListener('change', markAuto);
  quick.onchange = variant.onchange = selector.onchange = changeProfile;
  if (settings.locale) {
    view.querySelector('#profile').textContent = ui('Мовний профіль') + ' (' + ui(settings.source) + ') · ' + nameOf(settings.locale);
  }
  if (settings.interfaceCoverage === 'partial') {
    view.querySelector('#profile').append(' · ' + nameOf(new Intl.Locale(locale).language) + ' / English');
  } else if (settings.interfaceCoverage === 'names' || (settings.interfaceLocale === 'en' && new Intl.Locale(locale).language !== 'en')) {
    view.querySelector('#profile').append(' · Interface: English');
  }
  const message = view.querySelector('#message');
  async function save(key, value) {
    settings[key] = value;
    try { await chrome.storage.local.set({[profileStorageKey(settings.languageProfile,key)]:value}); message.textContent = ui('Збережено'); }
    catch { message.textContent = ui('Не вдалося зберегти зміни.'); }
  }
  const panelEnabled = view.querySelector('#panelEnabled');
  panelEnabled.checked = settings.panelEnabled;
  panelEnabled.disabled = false;
  panelEnabled.addEventListener('change', () => save('panelEnabled', panelEnabled.checked));
  const autoStereo = view.querySelector('#autoStereo');
  autoStereo.checked = settings.autoStereo;
  autoStereo.disabled = false;
  autoStereo.addEventListener('change', () => save('autoStereo', autoStereo.checked));
  const ukrainian = view.querySelector('#ukrainianSubtitles');
  ukrainian.checked = settings.ukrainianSubtitles;
  ukrainian.disabled = false;
  ukrainian.onchange = () => save('ukrainianSubtitles', ukrainian.checked);
  function field() {
    const input = document.createElement('input');
    input.setAttribute('list','languages');
    input.placeholder = ui('Назва або код мови');
    return input;
  }
  for (const [i, prefix] of ['first','second'].entries()) {
    const section = document.createElement('section');
    view.querySelector('main').append(section);
    const title = document.createElement('h2');
    title.textContent = i ? ui('Друга мова · підказка') : ui('Перша мова · для вивчення');
    section.append(title);
    const normal = document.createElement('label');
    if (i) {
      normal.textContent = ui('Звичайний режим · мова') + ' ';
      const fixed = field();
      fixed.value = nameOf(settings.secondLanguage);
      fixed.onchange = () => {
        const code = language(fixed.value);
        if (code) void save('secondLanguage',code);
        else { fixed.value = nameOf(settings.secondLanguage); message.textContent = ui('Введіть назву або код мови.'); }
      };
      normal.append(fixed);
    } else normal.textContent = ui('Звичайний режим · основна мова відео');
    section.append(normal);
    const mode = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = settings[prefix+'ListMode'];
    checkbox.onchange = () => save(prefix+'ListMode',checkbox.checked);
    mode.append(checkbox,' ' + ui('Ed за замовчуванням'));
    section.append(mode);
    const key = prefix+'List';
    const list = document.createElement('ol');
    const form = document.createElement('form');
    const input = field();
    input.setAttribute('aria-label',ui('Мова для додавання'));
    const add = document.createElement('button');
    add.textContent = ui('Додати');
    form.append(input,add);
    section.append(list,form);
    let dragged;
    function update(items) {
      void save(key,items);
      render();
      rebuildQuick(settings.languageProfile);
    }
    function move(from,to) {
      const items = [...settings[key]];
      items.splice(to,0,items.splice(from,1)[0]);
      update(items);
    }
    function render() {
      list.replaceChildren();
      settings[key].forEach((code,index) => {
        const li = document.createElement('li');
        li.draggable = true;
        li.ondragstart = event => { dragged = index; event.dataTransfer.setData('text/plain',code); };
        li.ondragend = () => { dragged = undefined; };
        li.ondragover = event => { if (dragged !== undefined) event.preventDefault(); };
        li.ondrop = event => { event.preventDefault(); if (dragged !== undefined) move(dragged,index); dragged = undefined; };
        const name = document.createElement('span');
        name.textContent = nameOf(code);
        li.append(name);
        for (const [symbol, label, disabled, action] of [
          ['↑',ui('Підняти'),index===0,()=>move(index,index-1)],
          ['↓',ui('Опустити'),index===settings[key].length-1,()=>move(index,index+1)],
          ['×',ui('Видалити'),false,()=>update(settings[key].filter(item=>item!==code))]
        ]) {
          const btn = document.createElement('button');
          btn.textContent = symbol; btn.title = label+' · '+name.textContent;
          btn.setAttribute('aria-label',btn.title); btn.disabled=disabled; btn.onclick=action;
          li.append(btn);
        }
        list.append(li);
      });
    }
    form.onsubmit = event => {
      event.preventDefault();
      const code = language(input.value);
      if (!code || settings[key].includes(code)) {
        message.textContent = code ? ui('Ця мова вже є у списку.') : ui('Введіть назву або код мови.');
        return;
      }
      update([...settings[key],code]); input.value = '';
    };
    render();
  }
  if (ticket !== revision) return;
  document.querySelector('#settings').replaceWith(view);
  document.documentElement.lang = locale;
  document.title = ui('Мовні пріоритети') + ' · ' + ui('Dual Listening');
  current = settings;
}

function refreshPage() {
  refresh().catch(error => { document.querySelector('#message').textContent = error.message; });
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.languageProfile && (!savingProfile || changes.languageProfile.newValue !== savingProfile)) refreshPage();
  else if (changes.panelEnabled) document.querySelector('#panelEnabled').checked = changes.panelEnabled.newValue === true;
});
async function refreshAuto() {
  if (!String(current?.languageProfile).startsWith('auto') || document.hidden) return;
  const latest = await readProfileSettings();
  if (latest.locale !== current.locale || latest.languageProfile !== current.languageProfile) refreshPage();
}
window.addEventListener('focus', refreshAuto);
window.addEventListener('languagechange', refreshAuto);
refreshPage();
