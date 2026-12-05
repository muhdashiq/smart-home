import { approveLibrary } from './widget-library';
import React, { useEffect, useRef, useState } from 'react';
import { householdRequest } from './household';
import { viewOptions } from './display-settings';
import DraftPreview from './DraftPreview';
import SpatialEditor from './SpatialEditor';
import { LayoutPicker, SlotEditor } from './SlotEditor';
import './composer.css';

function reordered(items, index, offset) {
  const next = items.slice();
  [next[index], next[index + offset]] = [next[index + offset], next[index]];
  return next;
}

export default function ViewBuilder({ member, draft, onChange, invalidView, lists = [], people = [], assigned = [], initialView, direct = false }) {
  const custom = draft.customViews || [];
  const [active, setActive] = useState(initialView || draft.views[0]);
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
  function selectView(id) {
    setActive(id);
    setMode('edit');
    setMobileDetail(true);
    focus('.active-view-heading');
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
  function removeView() {
    const enabled = draft.views.filter(id => id !== active);
    const views = enabled.length ? enabled : ['family'];
    onChange({ ...draft, views, customViews: custom.filter(item => item.id !== active) });
    selectView(views[0]);
    setNotice(name + ' removed.');
  }
  function backToEdit() {
    const trigger = mode === 'layouts' ? '.choose-layouts' : '.preview-draft';
    setMode('edit');
    focus(trigger);
  }

  return <div ref={host} className={'view-composer' + (mobileDetail ? ' show-detail' : '') + (direct ? ' direct-board-editor' : '')}>
    {!direct && <div className="view-outline">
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
      <button type="button" className="choose-layouts" disabled={custom.length >= 12} onClick={()=>{setMode('layouts');setMobileDetail(true);}}>Choose layouts</button>
      {custom.length >= 12 && <p>12 custom views per profile. Remove a view to add another.</p>}
    </div>}
    <section className="view-workspace" aria-label="Selected view">
      {!direct && <button className="back-views" type="button" onClick={() => {
        setMobileDetail(false); setMode('edit'); focus('#select-' + active);
      }}>Back to views</button>}
      {mode === 'layouts' && <LayoutPicker remaining={12-custom.length} onBack={backToEdit} onAdd={boards=>{
        onChange({...draft,customViews:[...custom,...boards],views:[...draft.views,...boards.map(board=>board.id)]});
        selectView(boards[0].id);setNotice(boards.length+' board layouts added to rotation.');
      }}/>}
      {mode === 'spatial' && <SpatialEditor member={member} profile={draft} lists={lists} assigned={assigned}
        onCancel={() => setMode('edit')} onDone={next => { onChange(next); setMode('edit'); return true; }}/>}
      {mode === 'preview' && <DraftPreview accounts={accounts} draft={draft} view={view || active} onBack={backToEdit}
        onEditWidget={() => selectView(active)} />}
      {mode === 'edit' && <>
        <header className="view-heading"><h3 className="active-view-heading" tabIndex={-1}>{name}</h3>
          <div className="composer-actions">
            <button type="button" className="preview-draft" onClick={() => setMode('preview')}>Preview draft</button>
          </div>
        </header>
        {active === 'family' && <button type="button" onClick={() => setMode('spatial')}>Edit Family hub</button>}
        {view?.layout === 'slots' && <>
          <label>Board name<input name="viewName" maxLength={60} value={view.name} onChange={e=>updateView({name:e.target.value})}/></label>
          <SlotEditor member={member} accounts={accounts} accountError={accountError} people={people} key={view.id} view={view} profile={draft} lists={lists} onChange={next=>updateView(next)}
            onLibraryChange={member ? undefined : widgetLibrary=>onChange(approveLibrary(draft,widgetLibrary))}/>
          {!direct && <button type="button" onClick={removeView}>Remove board</button>}
        </>}
      </>}
    </section>
    <span className="composer-status" role="status">{notice}</span>
  </div>;
}
