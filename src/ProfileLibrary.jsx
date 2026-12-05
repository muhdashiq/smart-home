import React, { useState } from 'react';
import { familyFits, familyTilesFor } from './family-tiles';
import { makeSlotBoard, updateSlots } from './slot-boards';
import { widgetCatalog } from './widget-catalog';
import WidgetLibrary from './WidgetLibrary';

function destinations(profile,widget) {
  const targets = [];
  if (profile.views.includes('family')) {
    const tiles = [...familyTilesFor(profile),widget];
    if (tiles.length<=12 && familyFits(tiles)) targets.push({
      id:'family',label:'Family hub',apply:()=>({...profile,familyTiles:tiles}),
    });
  }
  for (const view of profile.customViews || []) {
    function change(next) {
      return {...profile,customViews:profile.customViews.map(board=>board.id===view.id ? next : board)};
    }
    for (const [side,slots] of Object.entries(view.slots)) {
      slots.forEach((slot,index)=>{
        if (slot.widgetId || slot.size!==widget.size) return;
        targets.push({id:view.id+side+index,label:view.name+' · '+side+' · block '+(index+1),apply:()=>{
          const filled=slots.map((item,i)=>index===i ? {...item,widgetId:widget.id} : item);
          return change(updateSlots(view,side,filled,[widget]));
        }});
      });
    }
  }
  if ((profile.customViews?.length || 0)<12) targets.push({
    id:'new',label:'New board in rotation',apply:()=>{
      const view={...makeSlotBoard('family-hub'),name:widgetCatalog[widget.type].title,templateId:'custom',
        slots:{landscape:[{size:widget.size,col:1,row:1,widgetId:widget.id}]},widgets:[widget]};
      return {...profile,customViews:[...(profile.customViews || []),view],views:[...profile.views,view.id]};
    },
  });
  return targets;
}

export default function ProfileLibrary({profiles,onSave,onEdit,onBack}) {
  const [profileId,setProfileId]=useState(profiles[0]?.id || '');
  const profile=profiles.find(item=>item.id===profileId) || profiles[0];
  const [open,setOpen]=useState(false);
  const [pending,setPending]=useState(null);
  const [targetId,setTargetId]=useState('');
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState('');
  const targets=pending && profile ? destinations(profile,pending) : [];
  const selected=targets.find(target=>target.id===targetId) || targets[0];

  async function save(next,message) {
    if (saving) return false;
    setSaving(true);
    try {
      const saved=await onSave(next);
      setNotice(saved===false ? 'Could not save. Reopen the package and try again.' : message);
      return saved!==false;
    } catch (error) {
      setNotice(error.message || 'Could not save the widget library.');
      return false;
    } finally { setSaving(false); }
  }

  return <section className="comp-collection library-profile">
    <header><button type="button" onClick={onBack} disabled={saving}>Back to household</button><h1>Widget library</h1></header>
    {profile && <><label>Board profile<select value={profile.id} disabled={saving} onChange={e=>{
      setProfileId(e.target.value);setPending(null);setNotice('');
    }}>{profiles.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <button type="button" className="primary" disabled={saving || !!pending} onClick={()=>{setOpen(true);setNotice('');}}>Browse widgets</button>
      {open && <WidgetLibrary profile={profile} viewName={profile.name} addLabel="Choose a board" busy={saving} notice={notice}
        onBack={()=>{if (!saving) setOpen(false);}} onLibraryChange={widgetLibrary=>save({...profile,widgetLibrary},'Widget library saved.')}
        onAdd={widget=>{setOpen(false);setPending(widget);setTargetId('');setNotice('');}}/>}
      {pending && <section className="slot-controls"><h2>Add {widgetCatalog[pending.type].title}</h2>
        {targets.length ? <><label>Compatible board<select value={selected.id} disabled={saving} onChange={e=>setTargetId(e.target.value)}>
          {targets.map(target=><option key={target.id} value={target.id}>{target.label}</option>)}</select></label>
          <button type="button" className="primary" disabled={saving} onClick={async()=>{
            if (await save(selected.apply(),'Added to '+selected.label+'.')) setPending(null);
          }}>Add widget to board</button></> : <p>No board has room for this size.</p>}
        <button type="button" disabled={saving} onClick={()=>{setPending(null);setOpen(true);}}>Back to library</button></section>}
      {onEdit && <button type="button" disabled={saving} onClick={()=>onEdit(profile)}>Edit board profile</button>}</>}
    {!profile && <p>No board profiles are available.</p>}
    {!open && notice && <p role="status">{notice}</p>}
  </section>;
}
