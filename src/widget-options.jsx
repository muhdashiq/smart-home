import React from 'react';
import { sizeName } from './board-layout';
import { allowedSizes, compatibleModes, widgetCatalog } from './widget-catalog';

export default function WidgetOptions({ widget, edit, fits = () => true, lists = [], people = [] }) {
  const spec = widgetCatalog[widget.type];
  const settings = widget.settings || {};
  const set = (key, value) => edit({ settings: { ...settings, [key]: value } });
  const modes = compatibleModes[widget.type];
  const sizes = allowedSizes(widget);
  return <>
    <label>Widget size<select aria-label="Widget size" value={widget.size} onChange={e => edit({ size: e.target.value })}>
      {sizes.map(size => <option key={size} value={size} disabled={!fits({ ...widget, size })}>{sizeName(size)}</option>)}
    </select></label>
    {['list','calendar'].includes(widget.type) && (people.length>0 || widget.personId) && <label>Household member<select value={widget.personId || ''} onChange={e=>edit({personId:e.target.value || undefined})}>
      <option value="">Everyone</option>{widget.personId && !people.some(row=>row.id===widget.personId) && <option value={widget.personId}>Saved member</option>}
      {people.map(person=><option key={person.id} value={person.id}>{person.name}</option>)}</select></label>}
    {widget.type === 'list' && <label>Shared list<select aria-label="Shared list" value={widget.listId || ''} onChange={e => edit({ listId: e.target.value || undefined })}>
      <option value="">All shared lists</option>
      {widget.listId && !lists.some(list => list.id === widget.listId) && <option value={widget.listId}>Saved list</option>}
      {lists.filter(list => list.visibility === 'family').map(list => <option key={list.id} value={list.id}>{list.title}</option>)}
    </select></label>}
    {Object.entries(spec.settings).filter(([key])=>widget.type !== 'clock' || !['cities','city','accent','dayNight'].includes(key)).map(([key, field]) => field.type === 'text' ?
      <label key={key}>{field.label}<textarea maxLength={field.maxLength} value={settings[key] ?? field.default} onChange={event=>set(key,event.target.value)}/></label> : field.type === 'choiceList' ?
      <label key={key}>{field.label}<select multiple aria-label={field.label} value={settings[key] || []} onChange={event =>
        set(key,Array.from(event.target.selectedOptions,option=>option.value).slice(0,field.maxItems))}>
        {field.options.map(option=><option key={option}>{option}</option>)}</select></label> :
      field.type === 'boolean' ?
      <label className="check-label" key={key}><input type="checkbox" checked={settings[key] ?? field.default}
        onChange={e => set(key,e.target.checked)} />{field.label}</label> :
      <label key={key}>{field.label}<select aria-label={field.label} value={settings[key] ?? field.default} onChange={e => {
        const value = e.target.value;
        if (modes && key === 'mode' && !modes[value].includes(widget.size)) {
          const size = modes[value].find(size => fits({ ...widget, size }));
          edit({ size, settings: { ...settings, mode: value } });
        } else set(key, value);
      }}>{field.options.map(value => <option key={value} disabled={key === 'mode' && modes && !modes[value].some(size => fits({ ...widget, size }))}>{value}</option>)}</select></label>)}
  </>;
}
