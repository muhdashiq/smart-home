import React from 'react';
import { sleepColors } from './display-settings';

export default function SleepClock({ time, settings, date, protectPixels }) {
  return <div className={'sleep-clock' + (protectPixels ? ' protect-pixels' : '')} style={{ color: sleepColors[settings.color], opacity: 1 - settings.dimness / 100 }}>
    <time>{time}</time>
    {date && <p>{date}</p>}
  </div>;
}
