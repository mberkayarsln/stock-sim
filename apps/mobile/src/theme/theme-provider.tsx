import { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { buildTheme, Scheme, Theme } from './tokens';

interface ThemeContextValue {
  theme: Theme;
  override: Scheme | null;
  setOverride: (scheme: Scheme | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [override, setOverride] = useState<Scheme | null>(null);

  const value = useMemo<ThemeContextValue>(() => {
    const scheme: Scheme = override ?? (system === 'dark' ? 'dark' : 'light');
    return { theme: buildTheme(scheme), override, setOverride };
  }, [override, system]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx.theme;
}

export function useThemeControl() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeControl must be used within ThemeProvider');
  }
  return { override: ctx.override, setOverride: ctx.setOverride };
}
