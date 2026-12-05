import React, { useMemo, useState } from 'react';
import { slotDimensions } from './layout-catalog';
import { editorialCatalog } from './editorial-catalog';
import { familyTilesFor } from './family-tiles';
import { widgetCatalog } from './widget-catalog';

import { collectionBoard, widgetCollections, extraCapabilities, earlierReleases } from './widget-library';

export function usedPackages(profile) {
  const counts = {};
  const family = profile?.views?.includes('family') ? familyTilesFor(profile) : [];
  for (const widget of [...family,...(profile?.customViews || []).flatMap(view=>view.widgets)]) {
    if (Object.hasOwn(widgetCatalog,widget.type)) counts[widget.type] = (counts[widget.type] || 0)+1;
  }
  return counts;
}

export function LibraryBrowse({ tab, profile, library, counts, onLibraryChange, select, fitsType, query, busy, onCollection, onAutoUpdate, onRequest, onRollback, initialCollection, searchSize, onSearchSize, requests = [] }) {
  const [category,setCategory] = useState('');
  const [collection,setCollection] = useState(initialCollection || '');
  const [kids,setKids] = useState(Boolean(profile?.kidsMode));
  const [available,setAvailable] = useState(false);
  const [selected,setSelected] = useState(()=>widgetCollections[initialCollection]?.items.map(item=>item.key) || []);
  const [review,setReview] = useState('');
  const preview = useMemo(()=>collection && collectionBoard(collection,selected),[collection,selected]);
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
  const match = text=>query.toLowerCase().trim().split(/\s+/).every(term=>text.toLowerCase().includes(term));
  if (tab==='Installed' || tab==='Updates') {
    const entries = (tab==='Installed' ? installed : updates).filter(type=>match(widgetCatalog[type].title));
    return <div className="library-browse"><h3>{tab} · {profile?.name || 'This board layout'}</h3>
      {onAutoUpdate && <label><input type="checkbox" role="switch" disabled={busy} checked={profile.autoWidgetUpdates !== false}
        onChange={e=>onAutoUpdate(e.target.checked)}/> Install updates automatically</label>}
      {onAutoUpdate && <p>Updates that use new household data need approval.</p>}
      {!entries.length && <p role="status">{tab==='Installed' ? 'No matching installed widgets.' : 'All saved packages are up to date.'}</p>}
      {entries.sort((a,b)=>(counts[b]||0)-(counts[a]||0)).map(type=><article className="library-row" key={type}>{tile(type)}
        <small>v{library[type] || widgetCatalog[type].version} · {counts[type] || 0} placements</small>
        {onLibraryChange && updates.includes(type) && <button type="button" disabled={busy} onClick={()=>extraCapabilities(profile,type).length ? setReview(type) : update(type)}>
          {extraCapabilities(profile,type).length ? 'Review update' : 'Update to '+widgetCatalog[type].version}</button>}
        {review===type && updates.includes(type) && <div><p>Additional data used by v{widgetCatalog[type].version}: {extraCapabilities(profile,type).join(', ')}.</p>
          <button type="button" disabled={busy} onClick={()=>{update(type);setReview('');}}>Approve update</button>
          <button type="button" onClick={()=>setReview('')}>Not now</button></div>}
        {onRollback && library[type]===widgetCatalog[type].version && Object.keys(earlierReleases[type] || {}).map(version=>
          <button type="button" key={version} disabled={busy} onClick={()=>onRollback(type,version)}>Roll back to {version}</button>)}
        {!!library[type] && onLibraryChange && <button type="button" disabled={busy || Boolean(counts[type])} onClick={()=>remove(type)}>Remove from library</button>}
      </article>)}</div>;
  }
  if (tab==='Collections') {
    if (!collection) return <div className="library-browse"><h3>Collections</h3>
      {Object.entries(widgetCollections).filter(([name])=>match(name)).map(([name,group])=><button type="button" className="library-item" key={name}
        onClick={()=>{setCollection(name);setSelected(group.items.map(item=>item.key));}}>
        <strong>{name}</strong><small>{group.items.length} widgets</small></button>)}</div>;
    const group=widgetCollections[collection];
    const approval=group.items.some(item=>selected.includes(item.key) && updates.includes(item.type) && extraCapabilities(profile,item.type).length);
    return <div className="library-browse"><button type="button" onClick={()=>setCollection('')}>All collections</button><h3>{collection}</h3>
      {onCollection ? <>
        <div className="library-board-preview" aria-label={collection+' board preview'}>{preview.slots.landscape.map((slot,i)=>{
          const widget=preview.widgets.find(w=>w.id===slot.widgetId);
          const dimensions=slotDimensions(slot,'landscape');
          return <span key={i} style={{gridColumn:slot.col+' / span '+dimensions[0],gridRow:slot.row+' / span '+dimensions[1]}}>
            {widget ? widget.settings?.cities ? 'World clock' : widgetCatalog[widget.type].title : 'Empty'}</span>;
        })}</div>
        <p>{selected.length} of {group.items.length} selected</p>
        {group.items.map(item=>{
          const slots=Object.entries(preview.slots).flatMap(([side,variant])=>variant.flatMap((slot,i)=>{
            const widget=preview.widgets.find(w=>w.id===slot.widgetId);
            return widget && item.match(widget) ? [side+' '+(i+1)+' · '+slot.size] : [];
          }));
          return <label className="library-collection-row" key={item.key}><span><strong>{item.label}</strong><small>
            {slots.length ? 'Block '+slots.join(', ') : selected.includes(item.key) ? 'Library only' : 'Excluded'}</small></span>
            <input type="checkbox" role="switch" checked={selected.includes(item.key)} disabled={busy} aria-label={'Include '+item.label}
              onChange={e=>setSelected(e.target.checked ? [...selected,item.key] : selected.filter(key=>key!==item.key))}/></label>;
        })}
        {approval && <p>Review the selected package updates before installing this collection.</p>}
        <div className="library-collection-actions"><button type="button" disabled={busy || approval || !selected.length} onClick={()=>onCollection(collection,selected,false)}>Widgets only</button>
          <button type="button" disabled={busy || approval || !preview.widgets.length || (profile.customViews?.length || 0)>=12}
            onClick={()=>onCollection(collection,selected,true)}>Create board</button></div>
      </> : group.items.filter(item=>fitsType(item.type)).map(item=><button type="button" key={item.key} className="library-item" onClick={()=>select(item.type,item.key==='world' ? {cities:['Tokyo']} : undefined)}><strong>{item.label}</strong></button>)}
    </div>;
  }
  if (planned) return <article className="library-browse"><button type="button" onClick={()=>setPlanned(null)}>Back to categories</button>
    <h3>{planned.name}</h3><p>{planned.description}</p><p>Sizes {planned.sizes} · Planned for {planned.phase==='v1' ? 'v1' : 'phase '+planned.phase}</p>
    <p>A display package for this widget is unavailable in this build.</p>
    {onRequest && <button disabled={busy || requests.some(row=>row.name===planned.name)} onClick={()=>onRequest(planned.name)}>
      {requests.some(row=>row.name===planned.name) ? 'Requested' : 'Request widget'}</button>}</article>;
  const categories = editorialCatalog.filter(item=>!(kids || profile?.kidsMode) || item.kids);
  const sizeFits=item=>{
    if (!searchSize || item.type) return !item.type || fitsType(item.type);
    return item.sizes==='S–F' || item.sizes.split(/\s+/).includes(searchSize);
  };
  const items = categories.filter(row=>!category || row.category===category).map(row=>({...row,
    items:row.items.filter(item=>match(item.name+' '+item.description+' '+row.category) && sizeFits(item) && (!available || item.type)),
  })).filter(row=>row.items.length);
  return <div className="library-browse"><div className="library-filters">
    {tab==='Search' && <label>Size filter<select value={searchSize} onChange={e=>onSearchSize(e.target.value)}>
      <option value="">All sizes</option>{['S','M','L','W','XL','F'].map(size=><option key={size}>{size}</option>)}</select></label>}
    <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>
      {categories.map(row=><option key={row.category}>{row.category}</option>)}</select></label>
    <label><input type="checkbox" checked={kids || Boolean(profile?.kidsMode)} disabled={Boolean(profile?.kidsMode)} onChange={e=>{setKids(e.target.checked);setCategory('');}}/> Kids categories</label>
    <label><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/> Available packages</label></div>
    {tab==='Search' && <p role="status">{items.reduce((sum,row)=>sum+row.items.length,0)} matching widgets</p>}
    {items.map(row=><section key={row.category}><h3>{row.category}</h3>{row.items.map(item=><button key={item.name} type="button" className="library-item"
      onClick={()=>item.type ? select(item.type,item.name==='World clock' ? {cities:['Tokyo']} : undefined) : setPlanned(item)}>
      <strong>{item.name}</strong><small>{item.description} · {item.sizes} · {item.type ? 'Available' : 'Phase '+item.phase}</small></button>)}</section>)}
    {!items.length && <p role="status">No matching widgets.</p>}</div>;
}
