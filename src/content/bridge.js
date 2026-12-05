(() => {
  const lifecycle = new AbortController();
  const {signal} = lifecycle;
  function invalidated(error) {
    if (!/extension context invalidated/i.test(String(error))) return false;
    lifecycle.abort();
    return true;
  }
  let settings;
  function publish() {
    if (settings) document.dispatchEvent(new CustomEvent('bl-settings', { detail: JSON.stringify(settings) }));
  }
  document.addEventListener('bl-request-settings', publish, {signal});
  // The page-world recorder loads its audio worklet from the extension.
  try {
    document.documentElement.dataset.blTapWorklet = chrome.runtime.getURL('content/tap-worklet.js');
  } catch (error) {
    invalidated(error);
  }
  let revision = 0;
  async function read() {
    if (signal.aborted) return;
    const version = ++revision;
    let values;
    try {
      values = await readProfileSettings();
    } catch (error) {
      if (!invalidated(error)) throw error;
      return;
    }
    if (!signal.aborted && version === revision) {
      settings = values;
      publish();
    }
  }
  // Each page keeps the settings it was opened with: changes made in other tabs or on the
  // settings page apply to pages opened or reloaded afterwards, not to this one.
  void read();

  // Opening or closing the panel on the page stays on this page and is not saved globally.
})();
