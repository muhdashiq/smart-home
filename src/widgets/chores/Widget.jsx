import React from 'react';

export default function Chores({ settings, board, now, widget }) {
  const list = settings.list.trim().toLowerCase();
  const included = item => !list || item.listTitle?.toLowerCase()===list;
  const open = board.sharedItems.filter(included);
  const since = now.getTime()-7*86400000;
  const completed = board.completedSharedItems.filter(item=>included(item) && Date.parse(item.completedAt)>=since);
  const points = new Map();
  for (const item of completed) points.set(item.personId,(points.get(item.personId)||0)+Number(settings.points));
  const person = id => board.people.find(p=>p.id===id)?.name || 'Household';
  return <section className="panel board-widget"><h2>Chores and rewards</h2><strong>{open.length} open</strong>
    <ul>{open.slice(0,widget.size==='M'?1:4).map(item=><li key={item.id}><span>{item.title}</span><small>{person(item.personId)}</small></li>)}</ul>
    {points.size ? <p>{Array.from(points,([id,score])=>person(id)+' · '+score+' pts').join(' / ')} this week</p> : <small>No points in the past seven days.</small>}
  </section>;
}
