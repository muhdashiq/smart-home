import React, { useRef, useState } from 'react';
import { allowedSizes, compatibleModes, newWidget, widgetCatalog } from './widget-catalog';
import { dimensions } from './board-layout';
import { searchWidgets } from './widget-search';
import { SampleTile } from './DraftPreview';
import { widgetCollections } from './widget-library';
import { LibraryBrowse, usedPackages } from './LibraryBrowse';
import WidgetSheet, { SheetIcon } from './WidgetSheet';

const core = ['clock','calendar','list'];
const sizes = ['S','M','L','W','XL','F'];
const descriptions = { clock:'Cities, 4 renderings, 5 sizes', calendar:'Date, calendar and schedule modes', list:'Tasks, shopping and household lists' };
const oldNames = {compact:'M',wide:'W',full:'F'};
function possibleSizes(widget) {
  const allowed = allowedSizes(widget);
  return sizes.map(size=>allowed.includes(size) ? size : allowed.find(old=>oldNames[old]===size));
}

function ClockSample({mode}) {
  if (mode==='Analog') return <svg viewBox="0 0 100 100" className="ws-sample-analog" aria-label="Analog clock">
    <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="4"/>
    <path d="M50 50L30 42M50 50L19 64" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><circle cx="50" cy="50" r="4" fill="#b8432a"/></svg>;
  if (mode==='Flip') return <span className="ws-sample-flip"><b>09</b><b>41</b></span>;
  if (mode==='Word') return <span className="ws-sample-word">twenty to ten</span>;
  return <span>9:41</span>;
}

export default function WidgetLibrary({permitted,viewName,onAdd,onBack,fits=()=>true,lists=[],profile,onLibraryChange,slotSize,addLabel,busy=false,notice,onCollection,onAutoUpdate,onRollback,onRequest,requests=[]}) {
  const [query,setQuery] = useState('');
  const [tab,setTab] = useState('Discover');
  const standalone=!!(onCollection || onRequest);
  const [initialCollection,setInitialCollection]=useState('');
  const [sizeFilter,setSizeFilter] = useState('');
  const input = useRef(null);
  const library = profile?.widgetLibrary || {};
  const counts = usedPackages(profile);
  function choose(type,settings) {
    const item = newWidget(type);
    if (settings) item.settings=settings;
    if (type==='calendar' && (slotSize || sizeFilter)==='S') item.settings={mode:'Date'};
    const published = allowedSizes(item);
    const standard = [...published.filter(key=>sizes.includes(key)),...published.filter(key=>!sizes.includes(key))];
    const size = standard.find(size=>(!sizeFilter || size===sizeFilter) && fits({...item,size}));
    return {...item,size:size || item.size};
  }
  function fitsType(type) {
    if (permitted && !permitted.has(type)) return false;
    const size = slotSize || sizeFilter;
    if (!size) return true;
    const item = {type,settings:type==='calendar' && size==='S' ? {mode:'Date'} : undefined};
    return allowedSizes(item).includes(size) && fits({...item,size});
  }
  const [instance,setInstance] = useState(()=>!standalone && fitsType('clock') ? choose('clock') : null);
  function select(type,settings) { if (fitsType(type)) setInstance(choose(type,settings)); }
  function navigate(value) { setInitialCollection('');setTab(value);setInstance(null);setQuery(''); }
  const selected = instance?.type;
  const searchingCatalog=standalone && tab==='Discover' && !!query.trim();
  const entries = searchWidgets(widgetCatalog,query).filter(([type])=>fitsType(type));
  const groups = [
    ['First-party',core.map(type=>entries.find(([key])=>key===type)).filter(Boolean)],
    ['More widgets',entries.filter(([key])=>!core.includes(key))],
  ];
  const spec = widgetCatalog[selected];
  const mode = instance?.settings?.mode || spec?.settings?.mode?.default;
  const modes = spec?.settings?.mode?.options;
  const [w,h] = dimensions[instance?.size] || dimensions.M;
  const weather=selected==='current';
  const pinnedWeather=weather && profile?.widgetLibrary?.current==='1.0.0';
  const possible = spec && possibleSizes(weather ? {...instance,settings:{...instance.settings,mode:'Big value'}} : instance);
  function changeSize(size) {
    const next={...instance,size};
    if (weather && !allowedSizes(next).includes(size)) next.settings={...instance.settings,mode:'Big value'};
    setInstance(next);
  }
  function changeMode(value) {
    const next={...instance,settings:{...instance.settings,mode:value}};
    const allowed=allowedSizes(next);
    if (!allowed.includes(next.size) || !fits(next)) next.size=allowed.find(size=>fits({...next,size})) || allowed[0];
    setInstance(next);
  }
  return <WidgetSheet title={standalone ? 'Widget library' : 'Add widget'} className="widget-picker" onBack={onBack}>
    {notice && <div role="status" className="library-save-note">{notice}</div>}
    <div className="ws-catalog"><label className="ws-search"><SheetIcon name="Search" size={18}/><input ref={input} type="search"
      placeholder="Search widgets" aria-label="Search widgets" value={query} onChange={e=>{setQuery(e.target.value);setInstance(null);}}/></label>
      <nav aria-label="Widget library" className="library-nav">{['Discover','Categories','Collections','Installed','Updates'].map(key=>
        <button type="button" key={key} aria-pressed={tab===key} onClick={()=>navigate(key)}>{key}</button>)}</nav>
      <div className="ws-catalog-scroll">{tab==='Discover' && !searchingCatalog ? <>
      {!slotSize && <label className="library-size">Size filter<select value={sizeFilter} onChange={e=>{setSizeFilter(e.target.value);setInstance(null);}}>
        <option value="">All sizes</option>{sizes.map(size=><option key={size}>{size}</option>)}</select></label>}
      {standalone && !query && <section className="discover-collections"><h3>Collections</h3><div>
        {['Family hub','Calm bedroom'].map(name=><button type="button" key={name} onClick={()=>{navigate('Collections');setInitialCollection(name);}}>
          <strong>{name}</strong><small>{widgetCollections[name].items.length} widgets · with layout</small></button>)}</div></section>}
      {groups.map(([label,items])=>items.length>0 && <section key={label}><h3>{label}</h3>
        {items.map(([type,definition])=><button type="button" key={type} data-widget-type={type} aria-pressed={type===selected} onClick={()=>setInstance(choose(type))}>
          <i><SheetIcon name={type}/></i><span><strong>{definition.title}</strong><small>{descriptions[type] || definition.description}</small></span></button>)}</section>)}
        {!entries.length && <div><p role="status">No widgets match your search.</p><button type="button" onClick={()=>{setQuery('');input.current.focus();}}>Clear search</button></div>}
      </> : <LibraryBrowse key={tab} {...{tab,profile,library,counts,onLibraryChange,select,fitsType,query,busy,onCollection,onAutoUpdate,onRequest,onRollback,initialCollection,requests}} tab={searchingCatalog ? 'Search' : tab} searchSize={sizeFilter} onSearchSize={setSizeFilter}/>}
      </div></div>
    {spec && <div className="ws-picker-sheet"><span className="ws-grip"/>
      <header><h3>{spec.title}</h3><small>{oldNames[instance.size] || instance.size} · {w} × {h} grid units</small></header>
      <div className={'ws-preview '+(selected==='clock' ? 'ws-clock-preview':'')} aria-label={spec.title+' sample'}>
        {selected==='clock' ? <div style={{width:w*26,height:h*26,'--face-px':({S:17,M:34,L:40,W:34,F:72})[instance.size]+'px'}}><ClockSample mode={mode}/></div>
          : <SampleTile type={selected} instance={instance}/>}
      </div>
      <p className="library-detail-meta">{spec.description} · {spec.source} · v{spec.version}<br/>Data used: {weather ? 'Forecast for the configured display location' : spec.capabilities.join(', ') || 'None'}</p>
      {onLibraryChange && !library[selected] && <button type="button" className="library-install" disabled={busy}
        onClick={()=>onLibraryChange({...library,[selected]:spec.version})}>Install in this profile</button>}
      <fieldset><legend>Size</legend><div className="ws-sizes">{sizes.map((label,index)=>{
        const size=possible[index];
        return <button type="button" key={label} disabled={!size || !fits({...instance,size})}
          aria-pressed={Boolean(size && instance.size===size)} onClick={()=>changeSize(size)}>{label}</button>;
      })}</div></fieldset>
      {modes && <fieldset><legend>{selected==='clock' ? 'Rendering' : weather ? 'Representation' : 'Mode'}</legend><div className="ws-modes">{modes.map(value=>
        <button type="button" key={value} aria-pressed={mode===value}
          disabled={weather ? (pinnedWeather && value!=='Big value') || !compatibleModes.current[value].includes(instance.size)
            : compatibleModes[selected]?.[value] && !compatibleModes[selected][value].some(size=>fits({...instance,size,settings:{...instance.settings,mode:value}}))}
          onClick={()=>changeMode(value)}>{value}</button>)}</div></fieldset>}
      {selected==='list' && <label className="ws-list">Shared list<select value={instance.listId || ''} onChange={event=>setInstance({...instance,listId:event.target.value || undefined})}>
        <option value="">All shared lists</option>{lists.filter(list=>list.visibility==='family').map(list=><option key={list.id} value={list.id}>{list.title}</option>)}</select></label>}
      {!fits(instance) && <p role="status">This widget needs more room on the board.</p>}
      <button type="button" className="ws-add" disabled={busy || !fits(instance) || (onRequest && requests.some(row=>row.name===spec.title))} onClick={()=>onAdd(instance)}>{onRequest && requests.some(row=>row.name===spec.title) ? 'Requested' : addLabel || 'Add to '+viewName}</button>
    </div>}
  </WidgetSheet>;
}
