import React, { useEffect, useState } from 'react';
import { widgetCatalog } from './widget-catalog';
import { placeWidgets } from './board-layout';
import './board-widgets.css';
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

export function WidgetTile({ widget, context, position, portrait, onExpand, expanded, Component = renderers[widget.type] }) {
  const spec = widgetCatalog[widget.type];
  if (!spec) return <div className="widget-slot"><p className="panel">Unknown widget</p></div>;
  const settings = Object.fromEntries(Object.entries(spec.settings).map(([key, field]) =>
    [key, widget.settings?.[key] ?? field.default]));
  const board = {};
  for (const capability of spec.capabilities) {
    if (capability !== 'weather') board[capability] = context.board?.[capability] || [];
  }
  const weather = spec.capabilities.includes('weather') ? { location: context.location, demo: context.demo } : {};
  const interaction = widget.type === 'list' ? { canCheck: context.canCheck, stale: context.stale, deviceId: context.deviceId } : {};
  const placement = position && portrait ? {
    '--col': position.col, '--row': position.row, '--cols': position.width, '--rows': position.height,
    '--p-col': portrait.col, '--p-row': portrait.row, '--p-cols': portrait.width, '--p-rows': portrait.height,
  } : undefined;
  return <div style={placement} className={'widget-slot size-' + widget.size + ' motion-' + widget.motion + (expanded ? ' tile-expanded' : '')}>
    <WidgetBoundary key={JSON.stringify([widget, spec.version])} title={spec.title}>
      <Component sampleTime={context.demo} screenId={context.board?.screen?.id} sampleAccount={context.sampleAccounts?.get(widget.id)} widget={widget} settings={settings} board={board} now={context.now}
        timeZone={context.timeZone} clockFormat={context.clockFormat} {...weather} {...interaction} />
    </WidgetBoundary>
    {onExpand && <button type="button" className="tile-expand" aria-label={(expanded ? 'Close ' : 'Expand ') + spec.title}
      aria-expanded={Boolean(expanded)} onClick={onExpand} />}
  </div>;
}

export default function WidgetView({ view, ...context }) {
  const [selected, setSelected] = useState(null);
  const interactive = ['full', 'view'].includes(context.touch);
  useEffect(() => {
    if (!interactive || !selected) { setSelected(null); return; }
    const timer = setTimeout(() => setSelected(null), 30000);
    return () => clearTimeout(timer);
  }, [interactive, selected]);
  const standard = view.layout === 'board';
  const landscape = standard && placeWidgets(view.widgets);
  const portrait = standard && placeWidgets(view.widgets, true);
  return <section className={'custom-view' + (standard ? ' standard-board' : '')} aria-label={view.name}>
    <h1>{view.name}</h1>
    <div className={'widget-grid layout-' + view.layout}>
      {view.widgets.map((widget, i) => {
        const id = widget.id || i + widget.type;
        const expanded = interactive && id === selected;
        const tile = expanded && widgetCatalog[widget.type].sizes.includes('F') ? { ...widget, size: 'F' } : widget;
        return <WidgetTile key={id} widget={tile} context={context} position={landscape?.[i]} portrait={portrait?.[i]}
          expanded={expanded} onExpand={interactive ? () => setSelected(expanded ? null : id) : undefined} />;
      })}
    </div>
  </section>;
}
