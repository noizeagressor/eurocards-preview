(() => {
  'use strict';

  const key = 'eurocards-mini-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const app = window.Telegram?.WebApp;
  const telegram = app?.initData || (app?.platform && app.platform !== 'unknown') ? app : null;
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  let mode = 'auto';
  let select;

  function readMode() {
    try {
      const saved = localStorage.getItem(key);
      return saved === 'light' || saved === 'dark' ? saved : 'auto';
    } catch { return 'auto'; }
  }

  function apply() {
    const automatic = telegram ? telegram.colorScheme : (system.matches ? 'dark' : 'light');
    const theme = mode === 'auto' ? automatic : mode;
    const color = theme === 'dark' ? '#151922' : '#f6f7fa';
    root.dataset.theme = theme;
    root.dataset.themeMode = mode;
    meta.content = color;
    if (telegram?.isVersionAtLeast?.('6.1')) telegram.setBackgroundColor(color);
    if (telegram?.isVersionAtLeast?.('6.9')) telegram.setHeaderColor(color);
    if (telegram?.isVersionAtLeast?.('7.10')) telegram.setBottomBarColor(color);
    if (select) {
      select.value = mode;
      select.title = 'Тема оформления: ' + select.selectedOptions[0].textContent;
    }
  }

  mode = readMode();
  apply();
  telegram?.onEvent?.('themeChanged', apply);
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    mode = readMode();
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    select = document.getElementById('theme-choice');
    if (telegram) select.options[0].textContent = 'Как в Telegram';
    select.addEventListener('change', () => {
      mode = select.value;
      try {
        if (mode === 'auto') localStorage.removeItem(key);
        else localStorage.setItem(key, mode);
      } catch { /* The selection still applies to this session. */ }
      apply();
    });
    apply();
    select.closest('label').hidden = false;
  }, {once: true});
})();
