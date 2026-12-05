import { citiesFitSize } from './widgets/clock/capacity.js';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { boardFits, dimensions, placeWidgets, widgetLimit } from './board-layout';
import { familyFits, familyPlacement, familyTilesFor, tileDefinition } from './family-tiles';
import { upgradeDisplayInstances, widgetCatalog } from './widget-catalog';
import WidgetLibrary from './WidgetLibrary';
import WidgetOptions from './widget-options';
import ClockSettings from './ClockSettings';
import './spatial-editor.css';

function previewPosition(slot) {
  return { gridColumn: slot.col + ' / span ' + slot.width, gridRow: slot.row + ' / span ' + slot.height };
}

function useDialog(onBack) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    if (dialog.showModal) dialog.showModal(); else dialog.open = true;
    dialog.focus({ preventScroll:true });
    return () => { if (dialog.open && dialog.close) dialog.close(); trigger?.focus?.(); };
  }, []);
  return { ref, onCancel: event => { event.preventDefault(); onBack(); } };
}

export default function SpatialEditor({ profile, boardId, assigned = [], lists = [], onCancel, onDone, busy }) {
  const family = boardId === 'family';
  const [original] = useState(() => upgradeDisplayInstances(profile));
  const view = original.customViews?.find(board => board.id === boardId);
  const limit = widgetLimit(view?.layout);
  const title = family ? 'Family hub' : view.name;
  const [tiles, setTiles] = useState(() => family ? familyTilesFor(original) : view.widgets);
  const [selection, select] = useState(() => family && tiles.some(tile => tile.id === 'groceries') ? 'groceries' : tiles[0]?.id);
  const [page, setPage] = useState('board');
  const [message, setMessage] = useState('');
  const [undo, setUndo] = useState(null);
  const map = useRef(null);
  const drag = useRef(null);
  const picked = tiles.find(tile => tile.id === selection);
  const spec = picked && tileDefinition(picked);
  const fit = family ? familyFits : boardFits;
  const layout = (family ? familyPlacement : placeWidgets)(tiles);
  const modal = useDialog(back);

  function back() {
    if (busy) return;
    if (page === 'board') onCancel();
    else setPage('board');
  }
  function replacements(next) { return tiles.map(tile => tile.id === next.id ? next : tile); }
  function update(next) {
    const changed = replacements(next);
    if (!fit(changed)) { setMessage('This widget needs more room on the board.'); return; }
    setTiles(changed); setMessage(''); setUndo(null);
  }
  function remove() {
    setUndo({ tiles, selection });
    const remaining = tiles.filter(tile => tile.id !== selection);
    setTiles(remaining); select(remaining[0]?.id);
    setMessage(spec.title + ' removed.');
  }
  function add(tile) {
    if (!fit([...tiles,tile]) || tiles.length >= limit) return;
    setTiles([...tiles,tile]); select(tile.id); setPage('board'); setMessage(''); setUndo(null);
  }
  function setStyle(value) {
    update(picked.native ? {...picked,style:value} : {...picked,settings:{...picked.settings,style:value}});
  }
  async function save() {
    if (tiles === (family ? familyTilesFor(original) : view.widgets)) { onCancel(); return; }
    const next = family ? { ...original, familyTiles: tiles } : {
      ...original, customViews: original.customViews.map(board => board.id === boardId ? { ...board, widgets:tiles } : board),
    };
    if (await onDone(next) === false) setMessage('Could not save this board. Your draft is still open.');
  }
  function drop(event,tile) {
    const start = drag.current;
    drag.current = null;
    if (!start || start.id !== tile.id || Math.hypot(event.clientX-start.x,event.clientY-start.y)<8) return;
    const rect = map.current.getBoundingClientRect();
    const old = layout[tiles.indexOf(tile)];
    const col = Math.max(1,Math.min(13-old.width,old.col + Math.round((event.clientX-start.x)*12/rect.width)));
    const row = Math.max(1,Math.min(7-old.height,old.row + Math.round((event.clientY-start.y)*6/rect.height)));
    update({ ...tile, position:{col,row} });
  }
  function positions() {
    const choices = [];
    for (let row=1;row<=6;row++) for (let col=1;col<=12;col++) {
      if (fit(replacements({...picked,position:{row,col}}))) choices.push([col,row].join(','));
    }
    return choices;
  }

  const style = picked?.native ? picked.style || (picked.id === 'groceries' ? 'Clean' : spec.styles[0])
    : picked && (picked.settings?.style || widgetCatalog[picked.type].settings.style?.default);
  const preset = picked?.native && picked.id === 'world' && !picked.settings
    ? { cities:['New York','Dubai','Tokyo'], format:'24-hour' } : picked?.settings;
  return createPortal(<dialog {...modal} tabIndex={-1} className={'spatial-editor spatial-' + page} aria-label={'Edit ' + title}>
    {page === 'picker' ? <WidgetLibrary viewName={title} onBack={back} onAdd={add} lists={lists}
      fits={tile => tiles.length < limit && fit([...tiles,tile])} /> :
    page === 'clock' ? <ClockSettings widget={{...picked,settings:preset}} timeZone={profile.timeZone || undefined}
      clockFormat={profile.clockFormat} onBack={back} onChange={next => { update({...picked,settings:next.settings}); setPage('board'); }}/> :
    page === 'settings' ? <div className="spatial-form">
      <header><button type="button" onClick={back}>Back</button><strong>{spec.title} settings</strong></header>
      <label>Landscape position<select aria-label="Landscape position"
        value={picked.position ? picked.position.col + ',' + picked.position.row : ''} onChange={e => {
          const [col,row] = e.target.value.split(',').map(Number);
          update({...picked,position:col ? {col,row} : undefined});
        }}>
        <option value="">Automatic</option>{positions().map(value => <option key={value} value={value}>Column {value.split(',')[0]} · Row {value.split(',')[1]}</option>)}
      </select></label>
      {!picked.native && <WidgetOptions widget={picked} lists={lists} fits={tile => fit(replacements(tile))} edit={patch => update({...picked,...patch})}/>}
      {picked.native && <label>Style<select value={style} onChange={e => setStyle(e.target.value)}>
        {spec.styles.map(value => <option key={value}>{value}</option>)}</select></label>}
      {picked.type === 'clock' && <button className="spatial-primary" type="button" onClick={()=>setPage('clock')}>Clock settings</button>}
      <button type="button" className="spatial-primary" onClick={back}>Done</button>
    </div> :
    <div className="spatial-body">
      <div className="spatial-upper">
        <header className="spatial-bar"><button type="button" disabled={busy} onClick={onCancel}>Cancel</button>
          <strong>Edit {title}</strong><button type="button" disabled={busy} onClick={save}>Done</button></header>
        <p>Tap a widget to change its size or style. Drag to move.{assigned.length ? ' Shown on ' + assigned.map(d=>d.name).join(' and ') + '.' : ''}</p>
        <div className="spatial-frame"><div className="spatial-map" ref={map} aria-label="Board layout">{tiles.map((tile,i) =>
          <button type="button" key={tile.id} style={previewPosition(layout[i])} className={tile.native && tile.id === 'date' ? 'date-tile' : ''}
            aria-label={tileDefinition(tile).title + ', ' + tile.size} aria-pressed={selection===tile.id}
            onClick={()=>select(tile.id)} onPointerDown={e => { select(tile.id); drag.current={id:tile.id,x:e.clientX,y:e.clientY}; e.currentTarget.setPointerCapture?.(e.pointerId); }}
            onPointerUp={e=>drop(e,tile)} onPointerCancel={()=>{drag.current=null;}}
            onKeyDown={e=>{
              const moves={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
              if (!moves[e.key]) return;
              e.preventDefault(); select(tile.id);
              const [dx,dy]=moves[e.key];
              update({...tile,position:{col:layout[i].col+dx,row:layout[i].row+dy}});
            }}>{tileDefinition(tile).title}<small>{tile.size}</small>
          </button>)}</div></div>
        <button className="spatial-add" type="button" disabled={tiles.length>=limit} onClick={()=>{setPage('picker');setMessage('');}}>
          <span aria-hidden="true">＋</span>Add widget
        </button>
        {message && <div className="spatial-message" role="status">{message}{undo && <button type="button" onClick={()=>{
          setTiles(undo.tiles);select(undo.selection);setUndo(null);setMessage('');
        }}>Undo</button>}</div>}
      </div>
      {picked && <section className="spatial-sheet" aria-label="Selected widget">
        <div className="sheet-grip" aria-hidden="true"/>
        <header><div><h2>{spec.title}</h2><p>{spec.kind} · First-party</p></div>
          <span>{picked.size} · {dimensions[picked.size].join(' × ')}</span></header>
        <fieldset><legend>Size · only sizes this widget supports</legend>
          <div className="spatial-sizes">{[...new Set(['S','M','L','W','XL','F',...spec.sizes.filter(s=>s.length>2 && (!spec.sizes.includes('M') || s===picked.size))])].map(size =>
            <button key={size} type="button" aria-label={'Size '+size} aria-pressed={size===picked.size}
              disabled={!spec.sizes.includes(size) || (picked.type === 'clock' && !citiesFitSize(picked.settings,size)) || !fit(replacements({...picked,size}))} onClick={()=>update({...picked,size})}>{size}</button>)}</div>
          {picked.type === 'clock' && (picked.native ? spec.sizes : widgetCatalog.clock.sizes).some(size=>!citiesFitSize(picked.settings,size)) &&
            <small>Remove cities in Widget settings to use a smaller size.</small>}
        </fieldset>
        {!!spec.styles.length && <fieldset><legend>Style</legend><div className="spatial-styles">{spec.styles.map(value =>
          <button key={value} type="button" aria-pressed={value===style} onClick={()=>setStyle(value)}>{value}</button>)}</div></fieldset>}
        <div className="spatial-actions"><button className="spatial-primary" type="button"
          onClick={()=>setPage(picked.type === 'clock' ? 'clock' : 'settings')}>Widget settings</button>
          <button className="spatial-remove" type="button" onClick={remove}>Remove</button></div>
      </section>}
    </div>}
  </dialog>, document.body);
}
