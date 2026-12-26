/* ==========================================================================
   Nikaro Shared Theme, Color Scheme & Cross-Tab Sync Controller
   Follows Modern Web Guidance (dark-mode & dark-mode-toggle):
   - Default follows OS prefers-color-scheme (`light dark`)
   - Header 2-state toggle removes stored override when returning to OS scheme
   - Appearance studio 3-state control supports System / Light / Dark explicitly
   - Syncs across tabs & between index.html and privacy.html via storage event
   ========================================================================== */
(function () {
  const THEME_STORAGE_KEY = 'nikaro_theme';
  const SCHEME_STORAGE_KEY = 'nikaro_color_scheme';

  const THEMES = {
    silver:   { name: 'Silver',   lightBg: '#F3F4F7' },
    sapphire: { name: 'Sapphire', lightBg: '#EEF4FC' },
    emerald:  { name: 'Emerald',  lightBg: '#EBF7F2' },
    gold:     { name: 'Gold',     lightBg: '#F6F4EA' },
    amber:    { name: 'Amber',    lightBg: '#FBF1E9' },
    ruby:     { name: 'Ruby',     lightBg: '#FCF0EF' },
    quartz:   { name: 'Quartz',   lightBg: '#FBF0F8' },
    violet:   { name: 'Violet',   lightBg: '#F4F0FC' }
  };

  const DARK_BG = '#161618';
  const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, val) {
    try {
      if (val == null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, val);
      }
    } catch (_) {}
  }

  function getSystemScheme() {
    return mql && mql.matches ? 'dark' : 'light';
  }

  function getStoredScheme() {
    const val = readStorage(SCHEME_STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  }

  function getResolvedScheme() {
    return getStoredScheme() || getSystemScheme();
  }

  function getStoredTheme() {
    const val = readStorage(THEME_STORAGE_KEY);
    return val && THEMES[val] ? val : 'emerald';
  }

  function updateThemeColorMeta(themeKey, resolvedScheme) {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const theme = THEMES[themeKey] || THEMES.emerald;
    meta.setAttribute('content', resolvedScheme === 'dark' ? DARK_BG : theme.lightBg);
  }

  function syncSchemeUI() {
    const stored = getStoredScheme(); // null (system) | 'light' | 'dark'
    const resolved = stored || getSystemScheme();
    const metaScheme = document.querySelector('meta[name="color-scheme"]');
    if (metaScheme) {
      metaScheme.setAttribute('content', stored || 'light dark');
    }

    // Fallback attribute for older browsers without :has() / light-dark()
    if (stored) {
      document.documentElement.setAttribute('data-scheme', stored);
    } else {
      document.documentElement.removeAttribute('data-scheme');
    }

    // Sync 3-state segmented buttons if present on the page
    const activeChoice = stored || 'system';
    document.querySelectorAll('[data-scheme-choice]').forEach((btn) => {
      const choice = btn.getAttribute('data-scheme-choice');
      const isActive = choice === activeChoice;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    // Update theme-color meta for mobile browser chrome
    updateThemeColorMeta(getStoredTheme(), resolved);
  }

  function syncThemeUI(themeKey) {
    if (!THEMES[themeKey]) themeKey = 'emerald';
    document.documentElement.setAttribute('data-theme', themeKey);

    // Sync section preset pills & dropdown options
    document.querySelectorAll('[data-theme-key]').forEach((el) => {
      const isActive = el.getAttribute('data-theme-key') === themeKey;
      el.classList.toggle('is-active', isActive);
      if (el.hasAttribute('aria-pressed')) {
        el.setAttribute('aria-pressed', String(isActive));
      }
      if (el.getAttribute('role') === 'menuitemradio') {
        el.setAttribute('aria-checked', String(isActive));
      }
    });

    // Sync header theme button indicator (prefer localized label if present)
    const themeLabel = document.getElementById('currentThemeLabel');
    if (themeLabel) {
      const labelEl = document.querySelector('[data-theme-key="' + themeKey + '"] [data-theme-name]');
      themeLabel.textContent = (labelEl && labelEl.textContent) ? labelEl.textContent : THEMES[themeKey].name;
    }

    const themeDot = document.getElementById('currentThemeDot');
    if (themeDot) themeDot.className = 'theme-btn-dot dot-' + themeKey;

    // Sync gemstone SVG icons & favicon
    const iconPath = 'assets/icons/' + themeKey + '.svg';
    document.querySelectorAll('[data-nikaro-logo]').forEach((img) => {
      img.setAttribute('src', iconPath);
    });

    const favicon = document.querySelector("link[rel='icon']");
    if (favicon) favicon.setAttribute('href', iconPath);

    updateThemeColorMeta(themeKey, getResolvedScheme());
  }

  function setTheme(themeKey) {
    if (!THEMES[themeKey]) themeKey = 'emerald';
    writeStorage(THEME_STORAGE_KEY, themeKey);
    syncThemeUI(themeKey);

    // Close header theme dropdown if open
    const themeDropdown = document.getElementById('themeDropdown');
    const themeBtn = document.getElementById('themeBtn');
    if (themeDropdown) themeDropdown.classList.remove('is-open');
    if (themeBtn) themeBtn.setAttribute('aria-expanded', 'false');
  }

  // 3-state explicit choice ('system' | 'light' | 'dark')
  function setScheme(choice) {
    if (choice === 'light' || choice === 'dark') {
      writeStorage(SCHEME_STORAGE_KEY, choice);
    } else {
      writeStorage(SCHEME_STORAGE_KEY, null);
    }
    syncSchemeUI();
  }

  // 2-state header toggle per Modern Web Guidance:
  // flips currently rendered scheme; removes stored override if returning to OS scheme.
  function toggleScheme() {
    const rendered = getResolvedScheme();
    const target = rendered === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();
    if (target === system) {
      writeStorage(SCHEME_STORAGE_KEY, null);
    } else {
      writeStorage(SCHEME_STORAGE_KEY, target);
    }
    syncSchemeUI();
  }

  // React to OS color-scheme changes in real time (without deleting user pin)
  if (mql) {
    const onSystemChange = () => syncSchemeUI();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onSystemChange);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(onSystemChange);
    }
  }

  // Stay in sync across tabs (e.g. index.html <-> privacy.html)
  window.addEventListener('storage', (event) => {
    if (event.key === SCHEME_STORAGE_KEY) {
      syncSchemeUI();
    } else if (event.key === THEME_STORAGE_KEY) {
      syncThemeUI(getStoredTheme());
    }
  });

  // Expose clean namespace
  window.NikaroTheme = {
    THEMES,
    setTheme,
    setScheme,
    toggleScheme,
    getResolvedScheme,
    getStoredScheme,
    getStoredTheme,
    syncThemeLabel() {
      syncThemeUI(getStoredTheme());
    },
    init() {
      syncThemeUI(getStoredTheme());
      syncSchemeUI();
    }
  };
})();
