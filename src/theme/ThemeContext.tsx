import React, {createContext, useCallback, useContext, useMemo, useState} from 'react';
import {setSetting} from '../db';
import {Colors, darkColors, lightColors} from './index';

export type Mode = 'dark' | 'light';

type ThemeValue = {mode: Mode; colors: Colors; toggle: () => void};

const ThemeContext = createContext<ThemeValue>({
  mode: 'dark',
  colors: darkColors,
  toggle: () => {},
});

type Props = {initialMode: Mode; children: React.ReactNode};

export function ThemeProvider({initialMode, children}: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);

  const toggle = useCallback(() => {
    const next: Mode = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
    void setSetting('theme', next);
  }, [mode]);

  const value = useMemo(
    () => ({mode, colors: mode === 'dark' ? darkColors : lightColors, toggle}),
    [mode, toggle],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);