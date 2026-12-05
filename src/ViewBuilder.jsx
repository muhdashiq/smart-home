import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';
import { newWidget, widgetCatalog } from './widget-catalog';

function Choice({ label, value, options, onChange, format = String }) {
  return <label>{label}<select value={value} onChange={event => onChange(event.target.value)}>
    {options.map(option => <option key={option} value={option}>{format(option)}</option>)}
  </select></label>;
}

function WidgetList({ widgets, change, accounts }) {
  const [type, setType] = useState('clock');
  return <>
    {widgets.map((widget, index) => {
      const spec = widgetCatalog[widget.type];
      const edit = patch => change(widgets.map((item, i) => i === index ? { ...item, ...patch } : item));
      return <fieldset key={widget.id} className="screen-checks"><legend>{spec.title}</legend>
        <div className="form-grid">
          {widget.type === 'todo' && <label>Task account<select value={widget.connectionId || ''}
            onChange={event => edit({ connectionId: event.target.value || undefined })}>
            <option value="">Household tasks</option>
            {widget.connectionId && !accounts.some(account => account.id === widget.connectionId) && <option value={widget.connectionId}>Saved account (unavailable)</option>}
            {accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select></label>}
          <Choice label="Widget size" value={widget.size} options={spec.sizes} onChange={size => edit({ size })} />
          <Choice label={widget.type === 'photos' ? 'Change photo every' : 'Refresh widget every'} value={widget.seconds} options={spec.intervals}
            format={n => n < 60 ? n + ' seconds' : n / 60 + ' min'} onChange={n => edit({ seconds: Number(n) })} />
          <Choice label="Transition" value={widget.motion} options={spec.motions} onChange={motion => edit({ motion })} />
        </div>
        {Object.entries(spec.settings).map(([key, field]) => <label className="check-label" key={key}>
          <input type="checkbox" checked={widget.settings?.[key] ?? field.default}
            onChange={event => edit({ settings: { ...widget.settings, [key]: event.target.checked } })} />
          {field.label}
        </label>)}
        <button type="button" disabled={!index} onClick={() => {
          const next = widgets.slice();
          [next[index - 1], next[index]] = [next[index], next[index - 1]];
          change(next);
        }}>Move widget earlier</button>
        <button type="button" disabled={widgets.length === 1} onClick={() => change(widgets.filter((_, i) => i !== index))}>Remove widget</button>
      </fieldset>;
    })}
    <div className="form-grid">
      <Choice label="Widget catalog" value={type} options={Object.keys(widgetCatalog)} format={id => widgetCatalog[id].title} onChange={setType} />
      <button type="button" disabled={widgets.length >= 12} onClick={() => change([...widgets, newWidget(type)])}>Add widget</button>
    </div>
  </>;
}

export default function ViewBuilder({ views, change }) {
  const [accounts, setAccounts] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { householdRequest('todoist-accounts').then(data => setAccounts(data.accounts)).catch(e => setError(e.message)); }, []);
  return <fieldset className="screen-checks"><legend>Custom views</legend>
    {error && <p role="status">{error}</p>}
    {views.map((view, index) => {
      const edit = patch => change(views.map((item, i) => i === index ? { ...item, ...patch } : item));
      return <fieldset className="screen-checks" key={view.id}><legend>{view.name || 'New view'}</legend>
        <div className="form-grid">
          <label>View name<input required maxLength={60} value={view.name} onChange={e => edit({ name: e.target.value })} /></label>
          <Choice label="Layout" value={view.layout} options={['grid', 'stack']} onChange={layout => edit({ layout })} />
        </div>
        <WidgetList accounts={accounts} widgets={view.widgets} change={widgets => edit({ widgets })} />
        <button type="button" onClick={() => change(views.filter(item => item.id !== view.id))}>Remove view</button>
      </fieldset>;
    })}
    <button type="button" disabled={views.length >= 12} onClick={() => change([...views, {
      id: 'view-' + Date.now().toString(36), name: 'View ' + (views.length + 1), layout: 'grid', widgets: [newWidget('clock')],
    }])}>Add view</button>
  </fieldset>;
}
