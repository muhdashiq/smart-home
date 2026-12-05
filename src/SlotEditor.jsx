import React, { useState } from 'react';
import { availableBlocks, layoutChoices, mergedSlot, slotDimensions, splitSlot } from './layout-catalog';
import { makeSlotBoard, suggestedFill, updateSlots } from './slot-boards';
import { memberPackageTypes } from './widget-library';
import { widgetCatalog } from './widget-catalog';
import WidgetLibrary from './WidgetLibrary';
import WidgetOptions from './widget-options';
import ClockSettings from './ClockSettings';
import './slot-editor.css';

function SlotGrid({ slots, orientation, children, spaces = [], place }) {
  return <div className={'slot-grid ' + orientation}>
    {slots.map((slot,index)=>{
      const [w,h] = slotDimensions(slot,orientation);
      return <div key={index} style={{gridColumn:slot.col+' / span '+w,gridRow:slot.row+' / span '+h}}>{children(slot,index)}</div>;
    })}
    {spaces.map(space => <button className="slot-add" key={space.col + '-' + space.row} type="button"
      style={{gridColumn:space.col + ' / span 2', gridRow:space.row + ' / span 2'}}
      aria-label={'Place ' + space.size + ' at column ' + space.col + ', row ' + space.row} onClick={() => place(space)}>+</button>)}
  </div>;
}

export function LayoutPicker({ remaining, onAdd, onBack }) {
  const [orientation,setOrientation] = useState('landscape');
  const [selected,setSelected] = useState([]);
  return <section className="layout-picker">
    <header><button type="button" onClick={onBack}>Back to boards</button><h3>Choose layouts</h3></header>
    <div className="slot-toolbar">{['landscape','portrait'].map(key=><button type="button" key={key}
      aria-pressed={key===orientation} onClick={()=>setOrientation(key)}>{key}</button>)}</div>
    <button type="button" disabled={remaining < 1} onClick={()=>onAdd([{...makeSlotBoard('family-hub'),templateId:'custom',name:'Custom layout',slots:{[orientation]:[]}}])}>Build custom layout</button>
    <div className="layout-cards">{layoutChoices.filter(([,entry])=>entry.orientation===orientation).map(([id,entry])=>{
      const checked = selected.includes(id);
      return <button type="button" key={id} aria-pressed={checked} disabled={!checked && selected.length>=remaining}
        onClick={()=>setSelected(checked ? selected.filter(key=>key!==id) : [...selected,id])}>
        <SlotGrid slots={entry.blocks.map(([size,col,row])=>({size,col,row}))} orientation={orientation}>
          {slot=><i className={'slot-color-'+slot.size}/>}
        </SlotGrid><strong>{entry.name}</strong><small>{entry.blocks.length} blocks {checked && '· Board ' + (selected.indexOf(id) + 1)}</small>
      </button>;
    })}</div>
    <button type="button" className="primary" disabled={!selected.length} onClick={()=>onAdd(selected.map(makeSlotBoard))}>
      Add {selected.length || ''} {selected.length===1 ? 'layout' : 'layouts'}</button>
  </section>;
}

export function SlotEditor({ member, view, profile, lists, people, accounts = [], accountError, onChange, onLibraryChange }) {
  const [orientation,setOrientation] = useState(()=>view.slots.landscape ? 'landscape' : 'portrait');
  const [index,setIndex] = useState(0);
  const [page,setPage] = useState('');
  const [undo,setUndo] = useState(null);
  const [tool,setTool] = useState('S');
  const [building,setBuilding] = useState(view.templateId === 'custom');
  const permitted = member ? memberPackageTypes(profile) : undefined;
  const slots = view.slots[orientation];
  const slot = slots[index] || slots[0];
  const widget = view.widgets.find(item=>item.id===slot?.widgetId);
  function replace(next) {
    setUndo(view);
    onChange(next);
  }
  function patchSlots(next, additions) { replace(updateSlots(view,orientation,next,additions)); }
  function chooseWidget(newWidget) {
    patchSlots(slots.map((item,i)=>i===index ? {...item,widgetId:newWidget.id} : item),[newWidget]);
    setPage('');
  }
  function settings(patch) {
    setUndo(null);
    onChange({...view,widgets:view.widgets.map(item=>item.id===widget.id ? {...item,...patch} : item)});
  }
  function split(direction) {
    const pair = splitSlot(slot,orientation,direction);
    if (pair) patchSlots(slots.flatMap((item,i)=>i===index ? pair : [item]));
  }
  function merge(other) {
    const combined = mergedSlot(slot,slots[other],orientation);
    if (!combined) return;
    const start = Math.min(index,other);
    patchSlots(slots.flatMap((item,i)=>i===start ? [combined] : i===Math.max(index,other) ? [] : [item]));
    setIndex(start);
  }
  const spaces = availableBlocks(slots,orientation,tool);
  function place(space) {
    patchSlots([...slots, space]);
    setIndex(slots.length);
  }
  const usedCells = slots.reduce((count, item) => {
    const [width, height] = slotDimensions(item, orientation);
    return count + width * height;
  }, 0);
  const options = slots.map((other,i)=>i!==index && !other.widgetId && mergedSlot(slot,other,orientation) ? i : -1).filter(i=>i>=0);
  if (page==='library') return <WidgetLibrary viewName={view.name+' · block '+(index+1)} onBack={()=>setPage('')}
    permitted={permitted} onAdd={chooseWidget} fits={candidate=>candidate.size===slot.size} slotSize={slot.size} lists={lists}
    profile={profile} onLibraryChange={onLibraryChange}/>;
  if (page==='clock' && widget) return <ClockSettings widget={widget} timeZone={profile?.timeZone || undefined} clockFormat={profile?.clockFormat} onBack={()=>setPage('')} onChange={next=>{settings(next);setPage('');}}/>;
  return <section className="slot-editor">
    <div className="slot-toolbar">{Object.keys(view.slots).map(key=><button type="button" key={key} aria-pressed={orientation===key}
      onClick={()=>{setOrientation(key);setIndex(0);setPage('');setUndo(null);}}>{key}</button>)}</div>
    <SlotGrid slots={slots} orientation={orientation} spaces={building ? spaces : []} place={place}>{(item,i)=>{
      const type = view.widgets.find(w=>w.id===item.widgetId)?.type;
      return <button type="button" className={'slot-color-'+item.size} aria-pressed={i===index} onClick={()=>setIndex(i)}
        aria-label={'Block '+(i+1)+' · '+item.size+' · '+(type ? widgetCatalog[type].title : 'Empty')}>
        <b>{i+1}</b><strong>{type ? widgetCatalog[type].title : '+'}</strong><small>{item.size}</small></button>;
    }}</SlotGrid>
    <div className="slot-toolbar"><strong>{slots.filter(item=>item.widgetId).length} of {slots.length} filled</strong>
      <button type="button" disabled={slots.every(item=>item.widgetId)} onClick={()=>{
        let next = suggestedFill(view,orientation,people,permitted);
        for (const [side,other] of Object.entries(view.slots)) {
          if (side!==orientation && other.every(item=>!item.widgetId)) next=suggestedFill(next,side,people,permitted);
        }
        replace(next);
      }}>Suggested fill</button>
      {undo && <button type="button" onClick={()=>{onChange(undo);setIndex(0);setUndo(null);}}>Undo</button>}</div>
    <details className="slot-builder" open={building} onToggle={e => setBuilding(e.currentTarget.open)}><summary>Layout builder</summary>
      <p>{usedCells} of {orientation === 'portrait' ? 60 : 72} cells used · {spaces.length ? 'Tap + to place a block' : 'No space for this size'}</p>
      <label>Block size<select value={tool} onChange={e=>setTool(e.target.value)}>{['S','M','L','W','XL','F'].map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Place block<select value="" onChange={e=>{place(spaces[Number(e.target.value)]);}}>
        <option value="" disabled>{spaces.length ? 'Choose position' : 'No free space'}</option>{spaces.map((space,i)=><option key={i} value={i}>Column {space.col} · Row {space.row}</option>)}</select></label>
      {slot && <button type="button" onClick={()=>{patchSlots(slots.filter((_,i)=>i!==index));setIndex(0);}}>Remove selected block</button>}
    </details>
    {slot && <div className="slot-controls"><h4>Block {index+1} · {slot.size}</h4>
      <button type="button" onClick={()=>setPage('library')}>{widget ? 'Replace widget' : 'Choose widget'}</button>
      {widget && <><button type="button" onClick={()=>patchSlots(slots.map((item,i)=>i===index ? {size:item.size,col:item.col,row:item.row} : item))}>Clear block</button>
        {widget.type==='clock' && <button type="button" onClick={()=>setPage('clock')}>Clock settings</button>}
        {widget.type==='todo' && <label>Task account<select value={widget.connectionId || ''} onChange={e=>settings({connectionId:e.target.value || undefined})}>
          <option value="">Household tasks</option>
          {widget.connectionId && !accounts.some(account=>account.id===widget.connectionId) && <option value={widget.connectionId}>Saved account (unavailable)</option>}
          {accounts.map(account=><option key={account.id} value={account.id}>{account.name}</option>)}</select>{accountError && <small role="status">{accountError}</small>}</label>}
        <label>{widget.type==='photos' ? 'Change photo every' : 'Refresh widget every'}<select value={widget.seconds} onChange={e=>settings({seconds:Number(e.target.value)})}>
          {widgetCatalog[widget.type].intervals.map(n=><option key={n} value={n}>{n<60 ? n+' seconds' : n/60+' min'}</option>)}</select></label>
        <label>Transition<select value={widget.motion} onChange={e=>settings({motion:e.target.value})}>{widgetCatalog[widget.type].motions.map(m=><option key={m}>{m}</option>)}</select></label>
        <WidgetOptions people={people} widget={widget} edit={settings} lists={lists} fits={candidate=>candidate.size===slot.size}/></>}
      {!widget && <><div className="slot-toolbar">{['horizontal','vertical'].filter(dir=>splitSlot(slot,orientation,dir)).map(dir=>
        <button type="button" key={dir} onClick={()=>split(dir)}>Split {dir==='horizontal' ? 'side by side' : 'top and bottom'}</button>)}</div>
        {options.length>0 && <label>Merge with another empty block<select value="" onChange={e=>merge(Number(e.target.value))}>
          <option value="" disabled>Choose adjacent block</option>{options.map(i=><option key={i} value={i}>Block {i+1} · {slots[i].size}</option>)}</select></label>}</>}
    </div>}
  </section>;
}
