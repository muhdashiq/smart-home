import { useLayoutEffect } from 'react';
import { defaultTheme, findTheme, themeStyle } from './themes';

export default function useTheme(id) {
  useLayoutEffect(() => {
    const theme = findTheme(id) || findTheme(defaultTheme);
    const root = document.documentElement;
    const tokens = themeStyle(theme);
    root.style.colorScheme = theme.mode;
    for (const [key, value] of Object.entries(tokens)) {
      root.style.setProperty(key, value);
    }
    return () => {
      root.style.colorScheme = '';
      for (const key of Object.keys(tokens)) root.style.removeProperty(key);
    };
  }, [id]);
}
