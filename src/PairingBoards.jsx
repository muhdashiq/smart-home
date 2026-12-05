import React, { useState } from 'react';
import { LayoutPicker, SlotEditor } from './SlotEditor';
import { suggestedFill } from './slot-boards';
import ThemePicker from './ThemePicker';

export default function PairingBoards({ boards, setBoards, theme, setTheme, people, lists, onBack, onApprove, busy }) {
  const [page, setPage] = useState(boards.length ? 'fill' : 'pick');
  const [index, setIndex] = useState(0);
  const board = boards[index];
  function add(selected) {
    setIndex(boards.length);
    setBoards([...boards, ...selected]);
    setPage('fill');
  }
  function change(next) {
    setBoards(boards.map((item, i) => i === index ? next : item));
  }
  function remove() {
    setBoards(boards.filter((_, i) => i !== index));
    setIndex(0);
    if (boards.length === 1) setPage('pick');
  }
  // A skipped, untouched orientation gets its template's suggested widgets.
  // Keep deliberate empty blocks in partially filled orientations.
  function review() {
    setBoards(boards.map(view => Object.entries(view.slots).reduce((result, [side, slots]) =>
      slots.every(slot => !slot.widgetId) ? suggestedFill(result, side, people) : result, view)));
    setPage('review');
  }
  if (page === 'pick') return <LayoutPicker remaining={12 - boards.length} onAdd={add}
    onBack={boards.length ? () => setPage('fill') : onBack}/>;
  if (page === 'review') return <section className="layout-picker">
    <h2>Review display setup</h2>
    <ol>{boards.map(view => <li key={view.id}>{view.name}</li>)}</ol>
    <ThemePicker label="Display theme" value={theme} onChange={setTheme}/>
    <button type="button" disabled={busy} className="primary" onClick={onApprove}>Approve device</button>
    <button type="button" disabled={busy} onClick={() => setPage('fill')}>Back to boards</button>
  </section>;
  const ready = boards.every(view => view.name.trim() && Object.values(view.slots).every(slots => slots.length));
  return <section className="layout-picker"><h2>Fill your boards</h2>
    <label>Board in rotation<select value={index} onChange={e => setIndex(Number(e.target.value))}>
      {boards.map((item, i) => <option key={item.id} value={i}>{i + 1}. {item.name}</option>)}
    </select></label>
    <label>Board name<input value={board.name} maxLength={60} onChange={e => change({ ...board, name: e.target.value })}/></label>
    <SlotEditor key={board.id} view={board} profile={{ theme, views: boards.map(b => b.id), customViews: boards }}
      lists={lists} people={people} onChange={change}/>
    <div className="slot-toolbar">
      <button type="button" onClick={remove}>Remove board</button>
      {boards.length < 12 && <button type="button" onClick={() => setPage('pick')}>Add more layouts</button>}
    </div>
    <p>{ready ? 'Empty boards use suggested widgets when you continue.' : 'Give each board a name and at least one block per orientation.'}</p>
    <button type="button" className="primary" disabled={!ready} onClick={review}>Continue · theme and review</button>
    <button type="button" onClick={onBack}>Back to starting board</button>
  </section>;
}
