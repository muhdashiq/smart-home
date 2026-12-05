import React from 'react';
import { householdDate } from '../../household';
import { collectionDate, dayDistance } from '../calendar-days';

export default function BinDay({ settings, now, timeZone }) {
  const today = householdDate(timeZone,now);
  const next = collectionDate(settings.first, today, parseInt(settings.frequency,10));
  return <section className="panel board-widget"><h2>{settings.label || 'Bin day'}</h2>
    {next ? <><strong>{dayDistance(next,today)}</strong><time dateTime={next}>{next}</time></> : <p>Set the first collection date.</p>}
  </section>;
}
