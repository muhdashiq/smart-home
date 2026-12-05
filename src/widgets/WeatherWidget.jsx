import React from 'react';
import { WeatherCards } from '../DisplayCards';

export default function WeatherWidget({ widget, location, settings, ...props }) {
  return <WeatherCards key={location.latitude + ',' + location.longitude} location={location}
    mode={settings?.mode} size={widget.size} widgets={[widget.type]} interval={widget.seconds} {...props} />;
}
