import React, { useRef, useState } from 'react';
import { allowedSizes, newWidget, widgetCatalog } from './widget-catalog';
import { searchWidgets } from './widget-search';
import WidgetOptions from './widget-options';
import { SampleTile } from './DraftPreview';

export default function WidgetLibrary({ viewName, onAdd, onBack, fits = () => true, lists = [] }) {
  const [query, setQuery] = useState('');
  const [instance, setInstance] = useState(null);
  const selected = instance?.type;
  function select(type) {
    const widget = newWidget(type);
    const size = allowedSizes(widget).find(size => fits({ ...widget, size }));
    setInstance({ ...widget, size: size || widget.size });
  }
  const searchInput = useRef(null);
  const priority = ['clock','calendar','list'];
  const entries = searchWidgets(widgetCatalog, query).sort(([a],[b]) =>
    (priority.includes(a) ? priority.indexOf(a) : 3) - (priority.includes(b) ? priority.indexOf(b) : 3));
  const spec = selected && widgetCatalog[selected];
  return <section className="widget-library" aria-label="Widget library">
    <button type="button" onClick={onBack}>Back to view</button>
    <h3>Add a widget</h3>
    <input ref={searchInput} autoFocus type="search" aria-label="Search widgets" placeholder="Search by name or purpose"
      value={query} onChange={event => { setQuery(event.target.value); setInstance(null); }}
      onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
    <div className="library-columns">
      <ul className="library-results" aria-label="Matching widgets">
        {entries.map(([type, entry]) => <li key={type}>
          <button type="button" aria-pressed={selected === type} data-widget-type={type} onClick={() => select(type)}>
            <strong>{entry.title}</strong><span>{entry.description}</span>
            <small>{entry.source} · {entry.sizes.join(' / ')}</small>
          </button>
        </li>)}
      </ul>
      {entries.length === 0 && <div><p role="status">No widgets match your search.</p>
        <button type="button" onClick={() => { setQuery(''); searchInput.current.focus(); }}>Clear search</button></div>}
      {spec && <section className="library-example" aria-label={spec.title + ' sample'}>
        <h4>{spec.title}</h4><p className="planner-muted">Sample data</p>
        <SampleTile type={selected} instance={instance} />
        <div className="widget-choices"><WidgetOptions widget={instance} edit={patch => setInstance({ ...instance, ...patch })} fits={fits} lists={lists} /></div>
        {!fits(instance) && <p role="status">This size needs more room on the board.</p>}
        <button type="button" className="primary" disabled={!fits(instance)} onClick={() => onAdd(instance)}>Add to {viewName}</button>
      </section>}
    </div>
  </section>;
}
