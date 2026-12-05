import React from 'react';
import { ClockCard } from '../../DisplayCards';

export default function ClockWidget({ settings, ...props }) {
  return <ClockCard {...props} showDate={settings.showDate} />;
}
