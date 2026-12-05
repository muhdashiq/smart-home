import { dateLabel } from './date-time';
import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';

export default function TodoistTasks({ widget, screenId, now, timeZone, clockFormat }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const data = await householdRequest('widget-tasks?screen=' + encodeURIComponent(screenId) + '&widget=' + encodeURIComponent(widget.id));
        if (active) { setResult(data); setError(''); }
      } catch (failure) {
        if (active) { setResult(null); setError(failure.message); }
      } finally { pending = false; }
    }
    refresh();
    const timer = setInterval(refresh, widget.seconds * 1000);
    window.addEventListener('online', refresh);
    return () => { active = false; clearInterval(timer); window.removeEventListener('online', refresh); };
  }, [screenId, widget.id, widget.seconds, widget.connectionId]);
  return <TodoistTaskList result={result} error={error} now={now} timeZone={timeZone} clockFormat={clockFormat} />;
}

export function TodoistTaskList({ result, error, now, timeZone, clockFormat }) {
  return <section className="panel due-board"><h2>{result?.name || 'Todoist'}</h2>
    {error ? <p role="status">{error}</p> : !result ? <p>Loading tasks…</p> : !result.tasks.length ? <p>No active tasks.</p>
      : <ul>{result.tasks.map(task => <li key={task.id}><strong>{task.title}</strong><span>{dateLabel(task.due, { now, timeZone, clockFormat })}</span></li>)}</ul>}
  </section>;
}
