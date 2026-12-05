import React from 'react';
import { sleepColors } from './display-settings';

export default function SleepClock({ time, settings }) {
  return <div className="sleep-clock" style={{ color: sleepColors[settings.color], opacity: 1 - settings.dimness / 100 }}>
    <time>{time}</time>
  </div>;
}
