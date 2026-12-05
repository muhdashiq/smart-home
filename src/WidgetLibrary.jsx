import React, { useRef, useState } from 'react';
import { widgetCatalog } from './widget-catalog';
import { searchWidgets } from './widget-search';
import { SampleTile } from './DraftPreview';

export default function WidgetLibrary({ viewName, onAdd, onBack }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const searchInput = useRef(null);
  const entries = searchWidgets(widgetCatalog, query);
  const spec = selected && widgetCatalog[selected];
  return <section className="widget-library" aria-label="Widget library">
    <button type="button" onClick={onBack}>Back to view</button>
    <h3>Add a widget</h3>
    <input ref={searchInput} autoFocus type="search" aria-label="Search widgets" placeholder="Search by name or purpose"
      value={query} onChange={event => { setQuery(event.target.value); setSelected(null); }}
      onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
    <div className="library-columns">
      <ul className="library-results" aria-label="Matching widgets">
        {entries.map(([type, entry]) => <li key={type}>
          <button type="button" aria-pressed={selected === type} data-widget-type={type} onClick={() => setSelected(type)}>
            <strong>{entry.title}</strong><span>{entry.description}</span>
            <small>{entry.source} · {entry.sizes.join(' / ')}</small>
          </button>
        </li>)}
      </ul>
      {entries.length === 0 && <div><p role="status">No widgets match your search.</p>
        <button type="button" onClick={() => { setQuery(''); searchInput.current.focus(); }}>Clear search</button></div>}
      {spec && <section className="library-example" aria-label={spec.title + ' sample'}>
        <h4>{spec.title}</h4><p className="planner-muted">Sample data</p>
        <SampleTile type={selected} />
        <button type="button" className="primary" onClick={() => onAdd(selected)}>Add to {viewName}</button>
      </section>}
    </div>
  </section>;
}
