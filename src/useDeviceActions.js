import { useEffect, useState } from 'react';

const reloadReceiptKey = 'home-display-reload-receipt';
const noActions = [];

export function useActiveActions(actions = noActions) {
  const [, setTime] = useState(0);
  const now = Date.now();
  const active = actions.filter(({ expires }) => expires > now);
  const expiry = Math.min(...active.map(({ expires }) => expires));

  useEffect(() => {
    if (!Number.isFinite(expiry)) return undefined;
    const timer = window.setTimeout(() => setTime(Date.now()), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);

  return Object.fromEntries(active.map((action) => [action.kind, action]));
}

export function useDeviceReport(report, ready, sleeping, view, actions) {
  const { mode, view: viewAction, notice, reload } = actions;

  useEffect(() => {
    if (!ready) {
      report.current = {};
      return;
    }
    const receipts = [];
    if (mode) receipts.push({ id: mode.id, status: 'applied' });
    if (viewAction && !sleeping) receipts.push({ id: viewAction.id, status: 'applied' });
    if (notice && !sleeping) receipts.push({ id: notice.id, status: 'applied' });
    report.current = {
      build: document.querySelector('meta[name="home-display-build"]')?.content,
      mode: sleeping ? 'sleep' : 'awake',
      view: sleeping ? null : view,
      receipts,
    };
    if (!reload) return;

    try {
      if (sessionStorage.getItem(reloadReceiptKey) !== reload.id) {
        sessionStorage.setItem(reloadReceiptKey, reload.id);
        window.location.reload();
        return;
      }
      receipts.push({ id: reload.id, status: 'applied' });
    } catch {
      receipts.push({ id: reload.id, status: 'failed' });
    }
  }, [report, ready, sleeping, view, mode, viewAction, notice, reload]);
}
