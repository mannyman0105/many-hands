import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// The choice is per device. New installs start with the red-and-black dark palette.
const KEY = 'many-hands-theme';

function saved() {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#080809' : '#c41230');
}

const ThemeContext = createContext(null);
export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => saved() || 'dark');

  useEffect(() => apply(theme), [theme]);

  const value = useMemo(() => ({
    theme,
    dark: theme === 'dark',
    toggle() {
      const next = theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, next);
      } catch {
        // Private mode: the choice just won't be remembered.
      }
      setTheme(next);
    },
  }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
