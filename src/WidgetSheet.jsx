import React, { useLayoutEffect, useRef } from 'react';
import './widget-sheets.css';

export function SheetIcon({ name, size = 20 }) {
  const paths = {
    Back:'M15 6l-6 6 6 6', Search:'M20 20l-4.5-4.5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
    clock:'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M12 7.5V12l3 2',
    calendar:'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4', list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    Home:'M3 11l9-7 9 7v9H3z', Move:'M5 9h14M5 15h14', Remove:'M6 6l12 12M18 6 6 18',
    widget:'M4 4h16v16H4zM4 10h16M11 10v10',
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.widget}/></svg>;
}
export default function WidgetSheet({title,onBack,action,children,className}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog.showModal) dialog.showModal();
    else dialog.setAttribute('open','');
    dialog.querySelector('strong').focus();
    return () => dialog.close?.();
  },[]);
  return <dialog ref={ref} className={'widget-sheet '+className} aria-label={title} onCancel={e=>{e.preventDefault();onBack();}}>
    <div className="ws-header"><button type="button" aria-label="Back to board" onClick={onBack}><SheetIcon name="Back" size={24}/></button>
      <strong tabIndex={-1}>{title}</strong>{action || <span/>}</div>{children}
  </dialog>;
}
