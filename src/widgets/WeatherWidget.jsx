import React from 'react';
import { WeatherCards } from '../DisplayCards';

export default function WeatherWidget({ widget, location, ...props }) {
  return <WeatherCards key={location.latitude + ',' + location.longitude} location={location}
    widgets={[widget.type]} interval={widget.seconds} {...props} />;
}
