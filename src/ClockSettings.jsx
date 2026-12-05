import React, { useState } from 'react';
import WidgetSheet, { SheetIcon } from './WidgetSheet';
import { accentColors, cityZones, clockCities, clockLabel, maxCities, zoneDifference } from './widgets/clock/cities';

const toggles = [
  ['format','24-hour time','Afternoon times use 13:41'],
  ['showSeconds','Show seconds','Uses more power on TVs'],
  ['dayNight','Day and night icons','Sun or moon beside each city'],
];

export default function ClockSettings({ widget, onChange, onBack, timeZone, clockFormat = '24', now = new Date(), homeName }) {
  const [settings,setSettings] = useState(() => ({ ...widget.settings }));
  const [reorder,setReorder] = useState('');
  const cities = clockCities(settings);
  const legacySingle = settings.cities === undefined && cities.length === 1;
  const capacity = Math.max(maxCities(widget.size), legacySingle ? 1 : 0);
  const hour24 = settings.format === '24-hour' || ((!settings.format || settings.format === 'Display setting') && clockFormat === '24');
  const mode = hour24 ? '24' : '12';
  const home = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const homeLabel = homeName || Object.keys(cityZones).find(city => cityZones[city] === home) || home.split('/').pop().replace(/_/g,' ');
  const accent = settings.accent || 'Theme';
  function change(patch) { setSettings(value=>({...value,...patch})); }
  function move(index,step) {
    const order = [...cities];
    [order[index],order[index+step]] = [order[index+step],order[index]];
    change({cities:order});
    setReorder('');
  }
  function save() {
    if (legacySingle && maxCities(widget.size) === 0) {
      onChange({...widget,settings});
      return;
    }
    const {city,...saved} = settings;
    onChange({...widget,settings:{...saved,cities}});
  }
  return <WidgetSheet className="world-settings" title="World clock" onBack={onBack}
    action={<button type="button" className="ws-save" onClick={save}>Save</button>}>
    <div className="ws-settings-scroll">
      <section className="ws-card ws-cities"><header><h3>Cities</h3><small>{cities.length} of {capacity} at size {widget.size}</small></header>
        <div className="ws-city"><SheetIcon name="Home" size={18}/><span>{homeLabel} <small>· home</small></span><time>{clockLabel(now,home,mode)}</time></div>
        {cities.map((city,index) => {
          const zone = cityZones[city];
          const delta = zoneDifference(now,zone,home);
          return <React.Fragment key={city}><div className="ws-city"><button type="button" className="ws-move" aria-label={'Reorder '+city}
            aria-expanded={reorder === city} onClick={()=>setReorder(reorder === city ? '' : city)}><SheetIcon name="Move" size={18}/></button>
            <span>{city} <small>· {delta < 0 ? '−' : '+'}{Math.abs(delta)} h</small></span><time>{clockLabel(now,zone,mode)}</time>
            <button type="button" className="ws-remove" aria-label={'Remove '+city} onClick={()=>change({cities:cities.filter(name=>name!==city)})}><SheetIcon name="Remove" size={14}/></button></div>
            {reorder === city && <div className="ws-reorder"><button type="button" disabled={!index} onClick={()=>move(index,-1)}>Move earlier</button>
              <button type="button" disabled={index === cities.length-1} onClick={()=>move(index,1)}>Move later</button></div>}
          </React.Fragment>;
        })}
        {cities.length < capacity && <label className="ws-add-city">Add city<select value="" onChange={e=>{if(e.target.value) change({cities:[...cities,e.target.value]});}}>
          <option value="">Choose a city</option>{Object.entries(cityZones).filter(([city,zone])=>!cities.includes(city) && zone!==home).map(([city])=> <option key={city}>{city}</option>)}
        </select></label>}
        {capacity<6 && <p className="ws-city-hint">Switch to size W to show up to 6 cities</p>}
      </section>
      <section className="ws-card ws-switches">{toggles.map(([key,name,help])=>{
        const on = key==='format' ? hour24 : settings[key] ?? (key === 'dayNight');
        return <div key={key}><span>{name}<small>{help}</small></span>
          <button type="button" role="switch" aria-label={name} aria-checked={on} onClick={()=>change({[key]: key==='format' ? (on ? '12-hour':'24-hour') : !on})}><i/></button></div>;
      })}</section>
      <section className="ws-card ws-accents"><h3>Accent</h3><div>{Object.entries(accentColors).map(([name,color])=>
        <button type="button" key={name} aria-label={name} aria-pressed={accent===name} style={{'--swatch':color || 'var(--ws-ink)'}} onClick={()=>change({accent:name})}/>)}
        <small>{accent === 'Theme' ? 'From theme' : accent}</small></div><small>Background always follows the display theme.</small></section>
    </div>
  </WidgetSheet>;
}
