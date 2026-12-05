import React, { useState } from 'react';
import { householdDate, readStorage, saveStorage } from '../../household';

function DailySteps({ day, storageKey, steps, canControl, sampleTime }) {
  const [checked,setChecked] = useState(()=>{
    const saved = !sampleTime && readStorage(storageKey);
    return new Set(saved?.day===day && Array.isArray(saved.steps) ? saved.steps : []);
  });
  function toggle(step) {
    const next = new Set(checked);
    if (next.has(step)) next.delete(step);
    else next.add(step);
    setChecked(next);
    if (!sampleTime) saveStorage(storageKey,{day,steps:[...next]});
  }
  return <><small>{steps.filter(step=>checked.has(step)).length} of {steps.length} complete</small>
    <ol>{steps.map(step=><li key={step}>{canControl
      ? <label><input type="checkbox" checked={checked.has(step)} onChange={()=>toggle(step)}/> {step}</label>
      : <span>{checked.has(step)?'✓ ':''}{step}</span>}</li>)}</ol></>;
}
export default function Routines({ settings, now, timeZone, widget, screenId, sampleTime, canControl }) {
  const steps = [...new Set(settings.steps.split('\n').map(step=>step.trim()).filter(Boolean))];
  const day = householdDate(timeZone,now);
  const key = 'display-routine-'+screenId+'-'+widget.id;
  return <section className="panel board-widget"><h2>{settings.title || 'Routine'}</h2>{steps.length
    ? <DailySteps key={key+day} {...{steps,canControl,sampleTime,day}} storageKey={key}/>
    : <p>Add steps in board settings.</p>}</section>;
}
