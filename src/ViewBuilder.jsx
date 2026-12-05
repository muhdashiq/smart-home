import React, { useEffect, useRef, useState } from 'react';
import { householdRequest } from './household';
import { widgetCatalog } from './widget-catalog';
import { viewOptions } from './display-settings';
import DraftPreview from './DraftPreview';
import SpatialEditor from './SpatialEditor';
import WidgetLibrary from './WidgetLibrary';
import { availablePositions, boardFits, placeWidgets, widgetLimit } from './board-layout';
import { makeBoard, templates } from './board-templates';
import WidgetOptions from './widget-options';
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

function WidgetSettings({ widget, accounts, edit, fits, lists }) {
  const spec = widgetCatalog[widget.type];
  return <>
    <div className="form-grid">
      {widget.type === 'todo' && <label>Task account<select value={widget.connectionId || ''}
        onChange={event => edit({ connectionId: event.target.value || undefined })}>
        <option value="">Household tasks</option>
        {widget.connectionId && !accounts.some(account => account.id === widget.connectionId) && <option value={widget.connectionId}>Saved account (unavailable)</option>}
        {accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}
      </select></label>}
      <WidgetOptions widget={widget} edit={edit} fits={fits} lists={lists} />
      <Choice label={widget.type === 'photos' ? 'Change photo every' : 'Refresh widget every'} value={widget.seconds} options={spec.intervals}
        format={n => n < 60 ? n + ' seconds' : n / 60 + ' min'} onChange={n => edit({ seconds: Number(n) })} />
      <Choice label="Transition" value={widget.motion} options={spec.motions} onChange={motion => edit({ motion })} />
    </div>
  </>;
}

export default function ViewBuilder({ draft, onChange, todayOptions, invalidView, lists = [], assigned = [], initialView }) {
  const custom = draft.customViews || [];
  const [active, setActive] = useState(initialView || draft.views[0]);
  const [expanded, setExpanded] = useState(null);
  const [template, setTemplate] = useState('Focus');
  const [mode, setMode] = useState('edit');
  const [mobileDetail, setMobileDetail] = useState(Boolean(initialView));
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
    const next = makeBoard(template, template === 'Flexible grid' ? 'View ' + (custom.length + 1) : template === 'Blank' ? 'New board' : template);
    onChange({ ...draft, views: [...draft.views, next.id], customViews: [...custom, next] });
    selectView(next.id, next.widgets[0]?.id);
    setNotice(next.name + ' added.');
  }
  function removeView() {
    const enabled = draft.views.filter(id => id !== active);
    const views = enabled.length ? enabled : ['family'];
    onChange({ ...draft, views, customViews: custom.filter(item => item.id !== active) });
    selectView(views[0]);
    setNotice(name + ' removed.');
  }
  function editWidget(id, patch) {
    updateView({ widgets: view.widgets.map(item => item.id === id ? { ...item, ...patch } : item) });
  }
  function addWidget(widget) {
    const type = widget.type;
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
    focus(widgets.length ? '#edit-' + widgets[Math.min(index, widgets.length - 1)].id : '.add-widget');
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

  const fits = widgets => view?.layout !== 'board' || boardFits(widgets);
  const placements = view?.layout === 'board' && placeWidgets(view.widgets);
  return <div ref={host} className={'view-composer' + (mobileDetail ? ' show-detail' : '')}>
    <div className="view-outline">
      <h3>Boards in rotation</h3>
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
      <Choice label="Board template" value={template} options={Object.keys(templates)} onChange={setTemplate} />
      <button type="button" disabled={custom.length >= 12} onClick={addView}>Add board</button>
      {custom.length >= 12 && <p>12 custom views per profile. Remove a view to add another.</p>}
    </div>
    <section className="view-workspace" aria-label="Selected view">
      <button className="back-views" type="button" onClick={() => {
        setMobileDetail(false); setMode('edit'); focus('#select-' + active);
      }}>Back to views</button>
      {mode === 'spatial' && <SpatialEditor profile={draft} boardId="family" lists={lists} assigned={assigned}
        onCancel={() => setMode('edit')} onDone={next => { onChange(next); setMode('edit'); return true; }}/>}
      {mode === 'preview' && <DraftPreview accounts={accounts} draft={draft} view={view || active} onBack={backToEdit}
        onEditWidget={id => selectView(active, id)} />}
      {mode === 'library' && <WidgetLibrary viewName={name} onBack={backToEdit} onAdd={addWidget} lists={lists} fits={widget => fits([...view.widgets, widget])} />}
      {mode === 'edit' && <>
        <header className="view-heading"><h3 className="active-view-heading" tabIndex={-1}>{name}</h3>
          <div className="composer-actions">
            <button type="button" className="preview-draft" onClick={() => setMode('preview')}>Preview draft</button>
            {view && <button type="button" className="primary add-widget" disabled={view.widgets.length >= widgetLimit(view.layout)}
              onClick={() => setMode('library')}>Add widget</button>}
          </div>
        </header>
        {active === 'family' && <button type="button" onClick={() => setMode('spatial')}>Edit Family hub</button>}
        {active === 'today' && todayOptions}
        {active === 'tasks' && <p className="planner-muted">Shows household tasks due today or earlier.</p>}
        {active === 'photos' && <p className="planner-muted">Shows photos from the household album.</p>}
        {view && <>
          <div className="form-grid">
            <label>Board name<input name="viewName" maxLength={60} value={view.name} onChange={event => updateView({ name: event.target.value })} /></label>
            <Choice label="Layout" value={view.layout} options={['board', 'grid', 'stack'].filter(layout => layout === 'board' ? boardFits(view.widgets) : view.widgets.length > 0)}
              format={layout => ({board:'Standard grid',grid:'Flexible grid',stack:'Stack'})[layout]} onChange={layout => updateView({ layout })} />
          </div>
          {placements && <div className="board-map" aria-label="Board layout">
            {view.widgets.map((widget,i) => {
              const tile = placements[i];
              return <button key={widget.id} className={'map-' + widget.type} type="button" aria-pressed={expanded === widget.id}
                style={{ gridColumn: tile.col + ' / span ' + tile.width, gridRow: tile.row + ' / span ' + tile.height }}
                onClick={() => { setExpanded(widget.id); focus('#edit-' + widget.id); }}>
                {widgetCatalog[widget.type].title}<small>{widget.size}</small>
              </button>;
            })}
          </div>}
          <h4>Widgets <span className="planner-muted">({view.widgets.length}/{widgetLimit(view.layout)})</span></h4>
          {view.widgets.length >= widgetLimit(view.layout) && <p>{widgetLimit(view.layout)} widgets per view. Move or remove one to add another.</p>}
          <ol className="instance-list">{view.widgets.map((widget, index) => {
            const spec = widgetCatalog[widget.type];
            const open = expanded === widget.id;
            const source = widget.type === 'todo' ? (widget.connectionId
              ? accounts.find(account => account.id === widget.connectionId)?.name || 'Saved account (unavailable)'
              : 'Household tasks') : spec.source;
            const targets = custom.filter(item => item.id !== active && item.widgets.length < widgetLimit(item.layout) && (item.layout !== 'board' || boardFits([...item.widgets, widget])));
            return <li key={widget.id}>
              <button type="button" className="widget-row-toggle" id={'edit-' + widget.id} aria-expanded={open}
                onClick={() => setExpanded(open ? null : widget.id)}>
                <span className="widget-position">{index + 1}</span>
                <span><strong>{spec.title}</strong><small>{source} · {widget.size}</small></span><span aria-hidden="true">{open ? '−' : '+'}</span>
              </button>
              {open && <div className="instance-settings">
                <WidgetSettings widget={widget} accounts={accounts} lists={lists} fits={candidate => fits(view.widgets.map(item => item.id === widget.id ? candidate : item))} edit={patch => editWidget(widget.id, patch)} />
                {view.layout === 'board' && <label>Landscape position<select
                  value={widget.position ? widget.position.col + ',' + widget.position.row : ''} onChange={event => {
                    const [col, row] = event.target.value.split(',').map(Number);
                    editWidget(widget.id, { position: col ? { col, row } : undefined });
                  }}>
                  <option value="">Automatic</option>
                  {availablePositions(view.widgets, widget.id).map(({col,row}) =>
                    <option key={col + ',' + row} value={col + ',' + row}>Column {col} · Row {row}</option>)}
                </select></label>}
                {widget.type === 'todo' && accountError && <p role="status">{accountError}</p>}
                <div className="composer-actions">
                  <button type="button" disabled={index === 0 || !fits(reordered(view.widgets, index, -1))} onClick={() => reorderWidget(index, -1)}>Move widget earlier</button>
                  <button type="button" disabled={index === view.widgets.length - 1 || !fits(reordered(view.widgets, index, 1))} onClick={() => reorderWidget(index, 1)}>Move widget later</button>
                  <button type="button" disabled={view.widgets.length === 1 && view.layout !== 'board'} onClick={() => removeWidget(widget, index)}>Remove widget</button>
                </div>
                {view.widgets.length === 1 && view.layout !== 'board' && <p className="planner-muted">Each view needs at least one widget.</p>}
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
