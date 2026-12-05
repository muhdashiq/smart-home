import React from 'react';
import { ClockCard, EventCard, WeatherCards } from './DisplayCards';

export default function TodayBoard({ settings, config, board, now, timeZone, location, demo }) {
  const { widgets } = settings;
  return <div className={'board' + (widgets.length === 1 ? ' single-widget' : '')}>
    {widgets.includes('clock') && <ClockCard now={now} timeZone={timeZone} order={widgets.indexOf('clock')} clockFormat={settings.clockFormat} />}
    {widgets.includes('event') && <EventCard now={now} timeZone={timeZone} order={widgets.indexOf('event')}
      events={board?.events || []} people={board?.people || []} showSample={config.showSampleEvent && !board?.revision} clockFormat={settings.clockFormat} />}
    {(widgets.includes('current') || widgets.includes('forecast')) &&
      <WeatherCards key={location.latitude + ',' + location.longitude}
        widgets={widgets} location={location} now={now} demo={demo} clockFormat={settings.clockFormat} />}
  </div>;
}
