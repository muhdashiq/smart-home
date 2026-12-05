import React from 'react';
import { widgetCatalog } from './widget-catalog';
import renderers from 'virtual:widget-renderers';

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
      <Component screenId={context.board?.screen?.id} sampleAccount={context.sampleAccounts?.get(widget.id)} widget={widget} settings={settings} board={board} now={context.now}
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
