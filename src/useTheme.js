import { useLayoutEffect } from 'react';
import { defaultTheme, findTheme, themeStyle } from './themes';

// Approximate solar elevation from the day of year and UTC solar time.
function solarTheme(location) {
  const now = new Date();
  if (!Number.isFinite(location?.latitude) || !Number.isFinite(location?.longitude))
    return now.getHours() >= 6 && now.getHours() < 18 ? 'daylight' : 'midnight';
  const radians = Math.PI / 180;
  const day = (now - Date.UTC(now.getUTCFullYear(), 0, 1)) / 86400000;
  const phase = 2 * Math.PI * day / 365.25;
  const declination = 0.006918 - 0.399912 * Math.cos(phase) + 0.070257 * Math.sin(phase)
    - 0.006758 * Math.cos(2 * phase) + 0.000907 * Math.sin(2 * phase)
    - 0.002697 * Math.cos(3 * phase) + 0.00148 * Math.sin(3 * phase);
  const equation = 229.18 * (0.000075 + 0.001868 * Math.cos(phase) - 0.032077 * Math.sin(phase)
    - 0.014615 * Math.cos(2 * phase) - 0.040849 * Math.sin(2 * phase));
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes() + equation + 4 * location.longitude;
  const angle = (minutes / 4 - 180) * radians;
  const latitude = location.latitude * radians;
  return Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.cos(angle) > -0.0145
    ? 'daylight' : 'midnight';
}

export default function useTheme(id, location) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const auto = id === 'auto' || Boolean(findTheme(id)?.alternate && findTheme(id).alternate !== 'none');
    function update() {
      const current = id === 'auto' ? solarTheme(location) : id;
      const theme = findTheme(current, auto && solarTheme(location) === 'midnight') || findTheme(defaultTheme);
      const tokens = themeStyle(theme);
      root.style.colorScheme = theme.mode;
      for (const [key, value] of Object.entries(tokens)) {
        root.style.setProperty(key, value);
      }
    }
    update();
    const timer = auto ? window.setInterval(update, 60000) : null;
    return () => {
      window.clearInterval(timer);
      root.style.colorScheme = '';
      for (const key of Object.keys(themeStyle(findTheme(defaultTheme)))) root.style.removeProperty(key);
    };
  }, [id, location?.latitude, location?.longitude]);
}
