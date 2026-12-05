import React from 'react';
import { defaultTheme, findTheme, themes, themeStyle } from './themes';

export default function ThemePicker({ label, value, onChange }) {
  const current = findTheme(value) || findTheme(defaultTheme);
  return <details className="theme-picker">
    <summary>{label} <strong>{current.name}</strong></summary>
    {['dark', 'light'].map(mode => <fieldset key={mode}>
      <legend>{mode === 'dark' ? 'Dark' : 'Light'}</legend>
      <div className="theme-options">{themes.filter(theme => theme.mode === mode).map(theme =>
        <label key={theme.id} style={{ ...themeStyle(theme), colorScheme: theme.mode }}>
          <input type="radio" name={label} value={theme.id} checked={theme.id === current.id}
            onChange={() => onChange(theme.id)} />
          {theme.name}<i aria-hidden="true" />
        </label>)}</div>
    </fieldset>)}
  </details>;
}
