import React, { useEffect, useRef, useState } from 'react';
import { widgetCatalog } from './widget-catalog';
import TodoistTasks from './TodoistTasks';
import ClockWidget from './widgets/clock/ClockWidget';
import { WeatherCards } from './DisplayCards';
import { DueBoard, PhotoFrame } from './DisplayExtras';

function ScheduledHouseholdWidget({ widget, board, now, timeZone }) {
  const latest = useRef(board);
  latest.current = board;
  const [frame, setFrame] = useState(() => ({ board, index: 0 }));
  useEffect(() => {
    const timer = window.setInterval(() => setFrame(previous => ({
      board: latest.current, index: previous.index + 1,
    })), widget.seconds * 1000);
    return () => window.clearInterval(timer);
  }, [widget.seconds]);
  if (widget.type === 'todo') return <DueBoard board={frame.board} now={now} timeZone={timeZone} />;
  const photos = frame.board?.photos || [];
  const photo = photos[frame.index % Math.max(1, photos.length)];
  return <div key={photo?.id || 'empty'} className={'widget-content motion-' + widget.motion}><PhotoFrame photo={photo} /></div>;
}

function WeatherWidget({ widget, location, ...props }) {
  return <WeatherCards key={location.latitude + ',' + location.longitude} location={location}
    widgets={[widget.type]} interval={widget.seconds} {...props} />;
}

function TodoWidget(props) {
  return props.widget.connectionId ? <TodoistTasks {...props} /> : <ScheduledHouseholdWidget {...props} />;
}

const renderers = { clock: ClockWidget, current: WeatherWidget, forecast: WeatherWidget,
  todo: TodoWidget, photos: ScheduledHouseholdWidget };

class WidgetBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <section className="panel" role="status">
      <h2>{this.props.title}</h2><p>This widget is unavailable.</p>
      <button type="button" onClick={() => this.setState({ failed: false })}>Retry widget</button>
    </section>;
  }
}

export function WidgetTile({ widget, context, Component = renderers[widget.type] }) {
  const spec = widgetCatalog[widget.type];
  if (!spec) return <div className="widget-slot"><p className="panel">Unknown widget</p></div>;
  const settings = Object.fromEntries(Object.entries(spec.settings).map(([key, field]) =>
    [key, widget.settings?.[key] ?? field.default]));
  const board = {};
  for (const capability of spec.capabilities) {
    if (capability !== 'weather') board[capability] = context.board?.[capability] || [];
  }
  const weather = spec.capabilities.includes('weather') ? { location: context.location, demo: context.demo } : {};
  return <div className={'widget-slot size-' + widget.size + ' motion-' + widget.motion}>
    <WidgetBoundary key={JSON.stringify([widget, spec.version])} title={spec.title}>
      <Component screenId={context.board?.screen?.id} widget={widget} settings={settings} board={board} now={context.now}
        timeZone={context.timeZone} clockFormat={context.clockFormat} {...weather} />
    </WidgetBoundary>
  </div>;
}

export default function WidgetView({ view, ...context }) {
  return <section className="custom-view" aria-label={view.name}>
    <h1>{view.name}</h1>
    <div className={'widget-grid layout-' + view.layout}>
      {view.widgets.map((widget, i) => <WidgetTile key={widget.id || i + widget.type} widget={widget} context={context} />)}
    </div>
  </section>;
}
