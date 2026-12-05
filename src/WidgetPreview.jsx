import React, { useState } from 'react';
import { widgetCatalog } from './widget-catalog';
import { WidgetTile } from './WidgetView';

const sample = {
  now: new Date('2026-12-05T08:30:00Z'), timeZone: 'UTC', clockFormat: '24', demo: true,
  location: { name: 'Sample city', latitude: 0, longitude: 0 },
  board: { people: [{ id: 'sample', name: 'Alex' }],
    tasks: [{ id: 'task-1', title: 'Water the plants', personId: 'sample', due: '2026-12-05' }],
    photos: [{ id: 'photo-1', image: '/icon-192.png', caption: 'Sample photo' }] },
};

function FailedRenderer() {
  throw new Error('Simulated preview failure');
}

export default function WidgetPreview() {
  const [type, setType] = useState('clock');
  const [failFirst, setFailFirst] = useState(false);
  const spec = widgetCatalog[type];
  return <main className="dashboard custom-view">
    <h1>Widget developer preview</h1>
    <div className="form-grid">
      <label>Sample widget <select value={type} onChange={event => { setType(event.target.value); setFailFirst(false); }}>
        {Object.entries(widgetCatalog).map(([id, manifest]) => <option key={id} value={id}>{manifest.title}</option>)}
      </select></label>
      <label><input type="checkbox" checked={failFirst} onChange={event => setFailFirst(event.target.checked)} /> Simulate first tile failing</label>
    </div>
    <p>{spec.packageId} · {spec.version} · Host API {spec.hostApi.min}–{spec.hostApi.max}</p>
    {spec.sizes.map((size, index) => <section key={type + size} aria-label={size}>
      <h2>{size}</h2>
      <div className="widget-grid"><WidgetTile context={sample} Component={failFirst && index === 0 ? FailedRenderer : undefined}
        widget={{ type, size, motion: spec.motions[0], seconds: spec.intervals[0] }} /></div>
    </section>)}
  </main>;
}
