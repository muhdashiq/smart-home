import React, { useState } from 'react';
import { AppearancePresets, HouseholdPresence } from './HouseholdPreferences';
import ProfileLibrary from './ProfileLibrary';
import AppInstall from './AppInstall';
import { Icon } from './Companion';
import { widgetCatalog } from './widget-catalog';
import HouseholdInvite from './HouseholdInvite';

function Group({ title, count, children }) {
  return <section className="comp-group"><div className="comp-section-title"><h2>{title}</h2>{count && <span>{count}</span>}</div>
    <div className="comp-group-body">{children}</div></section>;
}

function Row({ title, detail, icon, tone = 'green', end, open }) {
  const label = <><i className={'comp-row-icon ' + tone}><Icon name={icon} size={19}/></i>
    <span className="comp-row-label"><strong>{title}</strong><small>{detail}</small></span></>;
  return <div className="comp-data-row">{open ? <button type="button" className="comp-row-main" onClick={open}>{label}</button> : <div className="comp-row-main">{label}</div>}{end}</div>;
}

function Audience({ personal, editable, busy, onChange, title }) {
  return <div role="group" className="comp-audience" aria-label={title + ' audience'}>{['Private', 'Shared'].map((label, i) =>
    <button key={label} disabled={!editable || busy} aria-label={label + ' ' + title} aria-pressed={personal === (i === 0)}
      onClick={() => { if (personal !== (i === 0)) onChange(); }}>{!i && <Icon name="Lock" size={12}/>} {label}</button>)}</div>;
}

export function CompanionContent({ state, select, openList, create, save, busy }) {
  const [menu, setMenu] = useState(false);
  const sharedEvents = state.events.filter(e => e.visibility !== 'private');
  const privateEvents = state.events.filter(e => e.visibility === 'private');
  const count = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
  return <div className="comp-collection">
    <header className="comp-landing-head"><h1>Content</h1><button className="comp-pill primary" onClick={() => setMenu(!menu)} aria-expanded={menu}>＋ New</button></header>
    {menu && <div className="comp-menu">{[['tasks','Task'],['shopping','Grocery item'],['events','Event'],['trips','Trip']].map(([key,label]) => <button key={key} onClick={() => create(key)}>{label}</button>)}
      <button onClick={() => select('tasks')}>Manage lists</button></div>}
    <p className="comp-intro">Only you can see private items. Shared items are visible to your household and can appear on displays.</p>
    <Group title="Lists">
      {state.lists.map(list => {
        const personal = list.visibility === 'personal';
        const editable = Boolean(state.member && state.member === list.owner);
        const change = () => {
          if (window.confirm(personal ? 'Share “' + list.title + '” with everyone in the household?' : 'Make “' + list.title + '” visible only to you?')) {
            save('lists', state.lists.map(item => item.id === list.id ? { ...item, visibility: personal ? 'family' : 'personal' } : item));
          }
        };
        return <Row key={list.id} title={list.title} detail={(personal ? 'Only you' : 'Household') + ' · ' + count(state.tasks.filter(t => t.listId === list.id && !t.completedAt).length, 'item')}
          icon="Content" tone={personal ? 'gray' : 'green'} open={() => openList(list.id)} end={<Audience {...{personal, editable, busy}} onChange={change} title={list.title}/>}/>;
      })}
      <Row title="Groceries" detail={'Household · ' + count(state.shopping.filter(i => !i.completedAt).length, 'item')} icon="Content" open={() => select('shopping')} end={<Audience personal={false} title="Household"/>}/>
    </Group>
    <Group title="Calendars">
      <Row title="Household calendar" detail={'Household · ' + count(sharedEvents.length, 'event')} icon="Calendar" tone="blue" open={() => select('events', 'shared')} end={<Audience personal={false} title="Household"/>}/>
      {state.member && <Row title="My calendar" detail={'Only you · ' + count(privateEvents.length, 'event')} icon="Calendar" tone="gray" open={() => select('events', 'private')} end={<Audience personal title="My calendar"/>}/>}
    </Group>
    <div className="comp-extra-links"><button onClick={() => select('trips')}>Trips</button><button onClick={() => select('photos')}>Photos</button></div>
  </div>;
}

export function CompanionHousehold({ state, select, addPerson, onSave, onEdit }) {
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState('');
  if (panel === 'library') return <ProfileLibrary member={state.member} profiles={state.displays} onSave={onSave} onEdit={onEdit} onBack={() => setPanel('')}/>;
  if (panel === 'presence') return <HouseholdPresence back={() => setPanel('')} member={state.member} profiles={state.displays}/>;
  if (panel === 'invite' && !state.member) return <HouseholdInvite people={state.people} addPerson={addPerson} back={() => setPanel('')}/>;
  if (panel === 'settings' && !state.member) return <AppearancePresets back={() => setPanel('')}/>;
  return <div className="comp-collection comp-household">
    <header className="comp-landing-head"><h1>Household</h1><button className="comp-pill" aria-expanded={menu} onClick={() => setMenu(!menu)}>Our home ⌄</button></header>
    {menu && <div className="comp-menu"><button onClick={() => select('account')}>Account</button><button onClick={() => select('people')}>Manage people</button></div>}
    <Group title="Members" count={<button className="comp-link" onClick={() => setPanel('presence')}>Who’s home</button>}>
      {state.people.map((person, index) => <button key={person.id} className="comp-person" onClick={() => select('people')}>
        <span className={'comp-initial tone-' + index % 4}>{person.name.trim().charAt(0).toUpperCase()}</span><span className="comp-row-label">
          <strong>{person.name}{person.id === state.member ? ' (you)' : ''}</strong><small>Household profile</small></span><span className="comp-badge">Member</span></button>)}
      {!state.people.length && <p className="comp-group-empty">No household members yet.</p>}
    </Group>
    {!state.member && <button className="comp-invite" onClick={() => setPanel('invite')}><Icon name="Add" size={17}/> Invite someone</button>}
    <Group title="Widgets in this household">{['First-party','Third-party'].map((label, i) => {
      const packages = Object.values(widgetCatalog).filter(widget => widget.packageId.startsWith('home-display/') === (i === 0));
      return packages.length ? <details key={label} className="comp-widget-group"><summary><span>{label}</span>
        <span>{packages.length} {packages.length === 1 ? 'widget' : 'widgets'} <Icon name="Arrow" size={14}/></span></summary>
        <ul>{packages.map(widget => <li key={widget.packageId}>{widget.title}</li>)}</ul></details>
        : <div key={label} className="comp-widget-empty"><span>{label}</span><span>None installed</span></div>;
    })}</Group>
    <Group title="Manage household">
      <Row title="Widget library" detail="Browse widgets and manage installed packages" icon="Content" open={() => setPanel('library')}/>
      {!state.member && <Row title="Household settings" detail="Household defaults and room presets" icon="Settings" open={() => setPanel('settings')}/>}
    </Group>
    <a className="comp-link" href="/screens/">Explore sample screens</a>
    <AppInstall name="Companion" />
  </div>;
}
