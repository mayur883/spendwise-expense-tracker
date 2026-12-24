import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const THEME_KEY = 'spendwise_theme';

function getSystemScheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getStoredOverride() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

function syncMeta(override) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = override ?? 'light dark';
  }
}

export function ThemeProvider({ children }) {
  const [override, setOverride] = useState(getStoredOverride);
  const [systemScheme, setSystemScheme] = useState(getSystemScheme);

  const theme = override ?? systemScheme;

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;
    const onChange = (e) => setSystemScheme(e.matches ? 'dark' : 'light');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === THEME_KEY) {
        setOverride(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    syncMeta(override);
  }, [theme, override]);

  const setThemePreference = useCallback((next) => {
    if (next === 'light' || next === 'dark') {
      setOverride(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // ignore
      }
    } else {
      setOverride(null);
      try {
        localStorage.removeItem(THEME_KEY);
      } catch {
        // ignore
      }
    }
  }, []);

  // Two-state toggle: revert to system if target matches current OS preference
  const toggleTheme = useCallback(() => {
    const target = theme === 'dark' ? 'light' : 'dark';
    const currentSystem = getSystemScheme();
    setThemePreference(target === currentSystem ? 'system' : target);
  }, [theme, setThemePreference]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        preference: override ?? 'system',
        systemScheme,
        setThemePreference,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
