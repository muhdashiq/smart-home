import React, { useState } from 'react';
import { editorialCatalog } from './editorial-catalog';
import { familyTilesFor } from './family-tiles';
import { widgetCatalog } from './widget-catalog';

export const collections = {
  'Kitchen essentials':['calendar','groceries','timer','note','clock'],
  'Family hub':['clock','calendar','list','current','photos'],
  'Morning brief':['clock','forecast','calendar','todo'],
};

export function usedPackages(profile) {
  const counts = {};
  const family = profile?.views?.includes('family') ? familyTilesFor(profile) : [];
  for (const widget of [...family,...(profile?.customViews || []).flatMap(view=>view.widgets)]) {
    if (Object.hasOwn(widgetCatalog,widget.type)) counts[widget.type] = (counts[widget.type] || 0)+1;
  }
  return counts;
}

export function LibraryBrowse({ tab, profile, library, counts, onLibraryChange, select, fitsType, query, busy }) {
  const [category,setCategory] = useState('');
  const [collection,setCollection] = useState('');
  const [kids,setKids] = useState(Boolean(profile?.kidsMode));
  const [available,setAvailable] = useState(false);
  const [planned,setPlanned] = useState(null);
  const installed = Object.keys(widgetCatalog).filter(type=>library[type] || counts[type]);
  const updates = installed.filter(type=>library[type] && library[type]!==widgetCatalog[type].version);
  function update(type) { onLibraryChange?.({...library,[type]:widgetCatalog[type].version}); }
  function remove(type) {
    const next = {...library};
    delete next[type];
    onLibraryChange?.(next);
  }
  function tile(type,label) {
    return <button type="button" className="library-item" key={type} onClick={()=>select(type)}><strong>{label || widgetCatalog[type].title}</strong>
      <small>{widgetCatalog[type].description}</small></button>;
  }
  const match = text=>text.toLowerCase().includes(query.trim().toLowerCase());
  if (tab==='Installed' || tab==='Updates') {
    const entries = (tab==='Installed' ? installed : updates).filter(type=>match(widgetCatalog[type].title));
    return <div className="library-browse"><h3>{tab} · {profile?.name || 'This board layout'}</h3>
      {!entries.length && <p role="status">{tab==='Installed' ? 'No matching installed widgets.' : 'All saved packages are up to date.'}</p>}
      {entries.map(type=><article className="library-row" key={type}>{tile(type)}
        <small>v{library[type] || widgetCatalog[type].version} · {counts[type] || 0} placements</small>
        {onLibraryChange && updates.includes(type) && <button type="button" disabled={busy} onClick={()=>update(type)}>Update to {widgetCatalog[type].version}</button>}
        {!!library[type] && onLibraryChange && <button type="button" disabled={busy || Boolean(counts[type])} onClick={()=>remove(type)}>Remove from library</button>}
      </article>)}</div>;
  }
  if (tab==='Collections') {
    return <div className="library-browse"><h3>{collection || 'Collections'}</h3>
      {collection ? <><button type="button" onClick={()=>setCollection('')}>All collections</button>
        {collections[collection].filter(type=>fitsType(type) && match(widgetCatalog[type].title)).map(type=>tile(type))}
        {!collections[collection].some(type=>fitsType(type) && match(widgetCatalog[type].title)) && <p>No matching widgets in this collection.</p>}</>
        : Object.entries(collections).map(([name,types])=><button type="button" className="library-item" key={name} onClick={()=>setCollection(name)}>
          <strong>{name}</strong><small>{types.filter(fitsType).length} compatible widgets</small></button>)}</div>;
  }
  if (planned) return <article className="library-browse"><button type="button" onClick={()=>setPlanned(null)}>Back to categories</button>
    <h3>{planned.name}</h3><p>{planned.description}</p><p>Sizes {planned.sizes} · Planned for {planned.phase==='v1' ? 'v1' : 'phase '+planned.phase}</p>
    <p>A display package for this widget is unavailable in this build.</p></article>;
  const categories = editorialCatalog.filter(item=>!(kids || profile?.kidsMode) || item.kids);
  const items = categories.filter(row=>!category || row.category===category).map(row=>({...row,
    items:row.items.filter(item=>match(item.name+' '+item.description+' '+row.category) && (!item.type || fitsType(item.type)) && (!available || item.type)),
  })).filter(row=>row.items.length);
  return <div className="library-browse"><div className="library-filters">
    <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>
      {categories.map(row=><option key={row.category}>{row.category}</option>)}</select></label>
    <label><input type="checkbox" checked={kids || Boolean(profile?.kidsMode)} disabled={Boolean(profile?.kidsMode)} onChange={e=>{setKids(e.target.checked);setCategory('');}}/> Kids categories</label>
    <label><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/> Available packages</label></div>
    {items.map(row=><section key={row.category}><h3>{row.category}</h3>{row.items.map(item=><button key={item.name} type="button" className="library-item"
      onClick={()=>item.type ? select(item.type,item.name==='World clock' ? {cities:['Tokyo']} : undefined) : setPlanned(item)}>
      <strong>{item.name}</strong><small>{item.description} · {item.type ? 'Available' : 'Planned'}</small></button>)}</section>)}
    {!items.length && <p role="status">No matching widgets.</p>}</div>;
}
