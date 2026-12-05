import React, { useId } from 'react';
import { defaultTheme, findTheme, themes, themeStyle } from './themes';

export default function ThemePicker({ label, value, onChange, photo, children }) {
  const family = useId();
  const current = findTheme(value) || findTheme(defaultTheme);
  const base = current.base || (current.id === 'auto' ? 'daylight' : current.id);
  const alternate = current.alternate || (current.id === 'auto' ? 'midnight' : 'none');
  function change(next = {}) {
    const color = next.color ?? current.accentHex ?? 'default';
    const style = next.style ?? current.style ?? 'solid';
    const day = next.base ?? base;
    const night = next.alternate ?? alternate;
    onChange(night === 'none' && style === 'solid' && color === 'default' ? day : ['custom', day, night, color, style].join(':'));
  }
  return <details className="theme-picker">
    <summary>{label} <strong>{current.name}</strong></summary>
    <figure className="palette-preview" aria-label={current.name + ' theme preview'} style={{...themeStyle(current),
      '--board-photo': photo ? 'url("' + photo + '") center / cover' : undefined}}>
      <span className="palette-time">9:41</span><span className="palette-city">Tokyo <strong>18:41</strong></span>
      <span className="palette-date">5</span><span className="palette-agenda">Schedule<i/><i/></span><span>Groceries<i/><i/></span>
      <figcaption>{current.id === 'auto' ? 'Daylight by day · Midnight after sunset' : current.name}
        {current.style === 'photo' && !photo && ' · Uses the first shared display photo when available'}</figcaption>
    </figure>
    {['dark', 'light'].map(mode => <fieldset key={mode}>
      <legend>{mode === 'dark' ? 'Dark' : 'Light'}</legend>
      <div className="theme-options">{themes.filter(theme => theme.mode === mode).map(theme =>
        <label key={theme.id} style={{ ...themeStyle(theme), colorScheme: theme.mode }}>
          <input type="radio" name={family} value={theme.id} checked={(current.base || current.id) === theme.id}
            onChange={() => theme.id === 'auto' ? onChange('auto') : change({ base: theme.id, alternate: 'none' })} />
          {theme.name}<i aria-hidden="true" />
        </label>)}</div>
    </fieldset>)}
    <fieldset className="personalize-theme"><legend>Personalize</legend>
      {current.mode === 'light' && <label>After sunset<select value={alternate} onChange={event => change({ alternate: event.target.value })}>
        <option value="none">Keep daytime theme</option>{themes.filter(t => t.mode === 'dark').map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select></label>}
      <label>Accent colour<input type="color" value={'#' + (current.accentHex && current.accentHex !== 'default' ? current.accentHex : current.accent.slice(1))}
        onChange={event => change({ color: event.target.value.slice(1) })}/></label>
      {current.accentHex && current.accentHex !== 'default' && <button type="button" onClick={() => change({ color: 'default' })}>Use theme accent</button>}
      <label>Background<select value={current.style || 'solid'} onChange={event => change({ style: event.target.value })}>
        {['Solid','Gradient','Texture','Photo'].map(style => <option key={style} value={style.toLowerCase()}>{style}</option>)}
      </select></label>
    </fieldset>
    {children}
  </details>;
}
