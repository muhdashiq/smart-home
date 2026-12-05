import React from 'react';
import { Checklist } from '../../FamilyHub';

export default function ListWidget({ board, settings, widget, now, timeZone, screenId, canCheck, stale, deviceId }) {
  const listId = widget.listId;
  const rows = board.sharedItems.filter(item => (!listId || item.listId === listId) && (!widget.personId || item.personId === widget.personId));
  const owner = board.people.find(person=>person.id===widget.personId);
  const title = owner ? owner.name + ' · List' : listId ? rows[0]?.listTitle || 'Shared list' : 'Shared lists';
  const person = id => board.people.find(row => row.id === id)?.name || '';
  if (settings.sort === 'Due date') rows.sort((a,b) => (a.due || '9999').localeCompare(b.due || '9999'));
  if (settings.sort === 'Assignee') rows.sort((a,b) => person(a.personId).localeCompare(person(b.personId)));
  const limit = { S: 1, M: 2, W: 2, L: 5, XL: 6, F: 10 }[widget.size] || 4;
  return <section className={'panel board-widget list-widget style-' + settings.style.toLowerCase().replace(/ /g, '-')}>
    {canCheck ? <Checklist title={title} board={{ people: board.people, sharedItems: rows }} now={now} timeZone={timeZone}
      screenId={screenId} deviceId={deviceId} canCheck={canCheck} stale={stale} expanded={widget.size === 'F'}
      limit={limit} showAssignee={settings.assignees} /> : <><h2>{title}</h2>
    {rows.length ? <><small>{rows.length} open</small><ul>{rows.slice(0,limit).map(item =>
      <li key={item.id}><i className="list-square" aria-hidden="true" /><span>{item.title}{settings.assignees && person(item.personId) && <small>{person(item.personId)}</small>}</span></li>)}</ul></> : <p>No open shared items.</p>}</>}
  </section>;
}
