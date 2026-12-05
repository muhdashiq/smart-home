import React, { useEffect, useRef, useState } from 'react';
import { householdRequest } from './household';
import { newWidget, widgetCatalog } from './widget-catalog';
import { viewOptions } from './display-settings';
import DraftPreview from './DraftPreview';
import WidgetLibrary from './WidgetLibrary';
import './composer.css';

function Choice({ label, value, options, onChange, format = String }) {
  return <label>{label}<select value={value} onChange={event => onChange(event.target.value)}>
    {options.map(option => <option key={option} value={option}>{format(option)}</option>)}
  </select></label>;
}

function reordered(items, index, offset) {
  const next = items.slice();
  [next[index], next[index + offset]] = [next[index + offset], next[index]];
  return next;
}

function WidgetSettings({ widget, accounts, edit }) {
  const spec = widgetCatalog[widget.type];
  return <>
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
        onChange={event => edit({ settings: { ...widget.settings, [key]: event.target.checked } })} />{field.label}
    </label>)}
  </>;
}

export default function ViewBuilder({ draft, onChange, todayOptions, invalidView }) {
  const custom = draft.customViews || [];
  const [active, setActive] = useState(draft.views[0]);
  const [expanded, setExpanded] = useState(null);
  const [mode, setMode] = useState('edit');
  const [mobileDetail, setMobileDetail] = useState(false);
  const [notice, setNotice] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [accountError, setAccountError] = useState('');
  const host = useRef(null);
  const names = new Map([...viewOptions, ...custom.map(view => [view.id, view.name || 'Untitled view'])]);
  const ids = [...draft.views, ...Array.from(names.keys()).filter(id => !draft.views.includes(id))];
  const view = custom.find(item => item.id === active);
  const name = names.get(active);

  useEffect(() => {
    let current = true;
    householdRequest('todoist-accounts').then(data => { if (current) setAccounts(data.accounts); })
      .catch(error => { if (current) setAccountError(error.message); });
    return () => { current = false; };
  }, []);

  function focus(selector) {
    requestAnimationFrame(() => host.current?.querySelector(selector)?.focus());
  }
  function selectView(id, widgetId = null) {
    setActive(id);
    setExpanded(widgetId);
    setMode('edit');
    setMobileDetail(true);
    focus(widgetId ? '#edit-' + widgetId : '.active-view-heading');
  }
  useEffect(() => {
    if (invalidView) {
      selectView(invalidView.id);
      focus('input[name=viewName]');
    }
  }, [invalidView]);
  function updateView(patch) {
    onChange({ ...draft, customViews: custom.map(item => item.id === active ? { ...item, ...patch } : item) });
  }
  function addView() {
    const clock = newWidget('clock');
    const next = { id: 'view-' + clock.id.slice(2), name: 'View ' + (custom.length + 1), layout: 'grid', widgets: [clock] };
    onChange({ ...draft, views: [...draft.views, next.id], customViews: [...custom, next] });
    selectView(next.id, clock.id);
    setNotice(next.name + ' added.');
  }
  function removeView() {
    const enabled = draft.views.filter(id => id !== active);
    const views = enabled.length ? enabled : ['today'];
    onChange({ ...draft, views, customViews: custom.filter(item => item.id !== active) });
    selectView(views[0]);
    setNotice(name + ' removed.');
  }
  function editWidget(id, patch) {
    updateView({ widgets: view.widgets.map(item => item.id === id ? { ...item, ...patch } : item) });
  }
  function addWidget(type) {
    const widget = newWidget(type);
    updateView({ widgets: [...view.widgets, widget] });
    selectView(active, widget.id);
    setNotice(widgetCatalog[type].title + ' added to ' + name + '.');
  }
  function reorderWidget(index, offset) {
    const widget = view.widgets[index];
    updateView({ widgets: reordered(view.widgets, index, offset) });
    setNotice(widgetCatalog[widget.type].title + ' moved to position ' + (index + offset + 1) + '.');
    focus('#edit-' + widget.id);
  }
  function removeWidget(widget, index) {
    const widgets = view.widgets.filter(item => item.id !== widget.id);
    updateView({ widgets });
    setExpanded(null);
    focus('#edit-' + widgets[Math.min(index, widgets.length - 1)].id);
    setNotice(widgetCatalog[widget.type].title + ' removed.');
  }
  function transferWidget(widget, targetId) {
    const destination = custom.find(item => item.id === targetId);
    onChange({ ...draft, customViews: custom.map(item => {
      if (item.id === active) return { ...item, widgets: item.widgets.filter(w => w.id !== widget.id) };
      if (item.id === targetId) return { ...item, widgets: [...item.widgets, widget] };
      return item;
    }) });
    selectView(targetId, widget.id);
    setNotice(widgetCatalog[widget.type].title + ' moved to ' + destination.name + '.');
  }
  function backToEdit() {
    const trigger = mode === 'library' ? '.add-widget' : '.preview-draft';
    setMode('edit');
    focus(trigger);
  }

  return <div ref={host} className={'view-composer' + (mobileDetail ? ' show-detail' : '')}>
    <div className="view-outline">
      <h3>Views in rotation</h3>
      <ul>{ids.map(id => {
        const index = draft.views.indexOf(id);
        const enabled = index >= 0;
        const title = names.get(id);
        return <li key={id} className={active === id ? 'selected' : ''}>
          <button type="button" className="view-link" id={'select-' + id} aria-current={active === id ? 'true' : undefined}
            onClick={() => selectView(id)}>{title}</button>
          <label className="rotation-toggle"><input type="checkbox" aria-label={'Include ' + title + ' in rotation'}
            checked={enabled} disabled={enabled && draft.views.length === 1}
            onChange={() => onChange({ ...draft, views: enabled ? draft.views.filter(key => key !== id) : [...draft.views, id] })} />{enabled ? 'On' : 'Off'}</label>
          {enabled && draft.views.length > 1 && <div className="rotation-order">
            {[-1, 1].map(offset => <button type="button" key={offset} aria-label={'Move ' + title + (offset < 0 ? ' earlier' : ' later')}
              disabled={index + offset < 0 || index + offset >= draft.views.length} onClick={() => {
                onChange({ ...draft, views: reordered(draft.views, index, offset) });
                setNotice(title + ' moved to rotation position ' + (index + offset + 1) + '.');
              }}>{offset < 0 ? 'Earlier' : 'Later'}</button>)}
          </div>}
        </li>;
      })}</ul>
      <button type="button" disabled={custom.length >= 12} onClick={addView}>Add view</button>
      {custom.length >= 12 && <p>12 custom views per profile. Remove a view to add another.</p>}
    </div>
    <section className="view-workspace" aria-label="Selected view">
      <button className="back-views" type="button" onClick={() => {
        setMobileDetail(false); setMode('edit'); focus('#select-' + active);
      }}>Back to views</button>
      {mode === 'preview' && <DraftPreview accounts={accounts} draft={draft} view={view || active} onBack={backToEdit}
        onEditWidget={id => selectView(active, id)} />}
      {mode === 'library' && <WidgetLibrary viewName={name} onBack={backToEdit} onAdd={addWidget} />}
      {mode === 'edit' && <>
        <header className="view-heading"><h3 className="active-view-heading" tabIndex={-1}>{name}</h3>
          <div className="composer-actions">
            <button type="button" className="preview-draft" onClick={() => setMode('preview')}>Preview draft</button>
            {view && <button type="button" className="primary add-widget" disabled={view.widgets.length >= 12}
              onClick={() => setMode('library')}>Add widget</button>}
          </div>
        </header>
        {active === 'today' && todayOptions}
        {active === 'tasks' && <p className="planner-muted">Shows household tasks due today or earlier.</p>}
        {active === 'photos' && <p className="planner-muted">Shows photos from the household album.</p>}
        {view && <>
          <div className="form-grid">
            <label>View name<input name="viewName" maxLength={60} value={view.name} onChange={event => updateView({ name: event.target.value })} /></label>
            <Choice label="Layout" value={view.layout} options={['grid', 'stack']} onChange={layout => updateView({ layout })} />
          </div>
          <h4>Widgets <span className="planner-muted">({view.widgets.length}/12)</span></h4>
          {view.widgets.length >= 12 && <p>12 widgets per view. Move or remove one to add another.</p>}
          <ol className="instance-list">{view.widgets.map((widget, index) => {
            const spec = widgetCatalog[widget.type];
            const open = expanded === widget.id;
            const source = widget.type === 'todo' ? (widget.connectionId
              ? accounts.find(account => account.id === widget.connectionId)?.name || 'Saved account (unavailable)'
              : 'Household tasks') : spec.source;
            const targets = custom.filter(item => item.id !== active && item.widgets.length < 12);
            return <li key={widget.id}>
              <button type="button" className="widget-row-toggle" id={'edit-' + widget.id} aria-expanded={open}
                onClick={() => setExpanded(open ? null : widget.id)}>
                <span className="widget-position">{index + 1}</span>
                <span><strong>{spec.title}</strong><small>{source} · {widget.size}</small></span><span aria-hidden="true">{open ? '−' : '+'}</span>
              </button>
              {open && <div className="instance-settings">
                <WidgetSettings widget={widget} accounts={accounts} edit={patch => editWidget(widget.id, patch)} />
                {widget.type === 'todo' && accountError && <p role="status">{accountError}</p>}
                <div className="composer-actions">
                  <button type="button" disabled={index === 0} onClick={() => reorderWidget(index, -1)}>Move widget earlier</button>
                  <button type="button" disabled={index === view.widgets.length - 1} onClick={() => reorderWidget(index, 1)}>Move widget later</button>
                  <button type="button" disabled={view.widgets.length === 1} onClick={() => removeWidget(widget, index)}>Remove widget</button>
                </div>
                {view.widgets.length === 1 && <p className="planner-muted">Each view needs at least one widget.</p>}
                {view.widgets.length > 1 && targets.length > 0 && <label className="transfer-widget">Move to another view
                  <select value="" onChange={event => transferWidget(widget, event.target.value)}>
                    <option value="" disabled>Choose a view</option>{targets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select></label>}
              </div>}
            </li>;
          })}</ol>
          <button type="button" onClick={removeView}>Remove view</button>
        </>}
      </>}
    </section>
    <span className="composer-status" role="status">{notice}</span>
  </div>;
}
