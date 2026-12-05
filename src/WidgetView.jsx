import React, { useEffect, useState } from 'react';
import { earlierRelease } from './widget-library';
import { widgetCatalog } from './widget-catalog';
import { slotDimensions } from './layout-catalog';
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
  const installedVersion = context.board?.screen?.widgetLibrary?.[widget.type];
  if (installedVersion && installedVersion !== spec.version && !earlierRelease(widget.type,installedVersion)) return <div className="widget-slot" style={position ? {
    gridColumn: position.col+' / span '+position.width, gridRow: position.row+' / span '+position.height
  } : undefined}><section className="panel" role="status"><h2>{spec.title}</h2><p>Update this widget in the household library.</p></section></div>;
  const settings = Object.fromEntries(Object.entries(spec.settings).map(([key, field]) =>
    [key, widget.settings?.[key] ?? field.default]));
  if (widget.type === 'current' && installedVersion === '1.0.0') settings.mode = 'Big value';
  const board = {};
  for (const capability of spec.capabilities) {
    if (capability !== 'weather') board[capability] = context.board?.[capability] || [];
  }
  const weather = spec.capabilities.includes('weather') ? { location: context.location, demo: context.demo, temperatureUnit: context.board?.screen?.temperatureUnit } : {};
  const interaction = widget.type === 'list' ? { canCheck: context.canCheck, stale: context.stale, deviceId: context.deviceId } : {};
  const placement = position && portrait ? {
    '--col': position.col, '--row': position.row, '--cols': position.width, '--rows': position.height,
    '--p-col': portrait.col, '--p-row': portrait.row, '--p-cols': portrait.width, '--p-rows': portrait.height,
  } : undefined;
  return <div style={placement} className={'widget-slot size-' + widget.size + ' motion-' + widget.motion + (expanded ? ' tile-expanded' : '')}>
    <WidgetBoundary key={JSON.stringify([widget, spec.version])} title={spec.title}>
      <Component pairedDevice={widget.type === 'guestwifi' && !context.preview && !context.stale ? context.deviceId : undefined} canControl={context.touch === 'full'} sampleTime={context.demo} screenId={context.board?.screen?.id} sampleAccount={context.sampleAccounts?.get(widget.id)} widget={widget} settings={settings} board={board} now={context.now}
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
  const host = React.useRef(null);
  const [orientation,setOrientation] = useState(context.orientation || 'landscape');
  useEffect(()=>{
    if (view.layout !== 'slots' || context.orientation) return;
    const query = host.current?.ownerDocument.defaultView.matchMedia('(orientation: portrait)');
    if (!query) return;
    function update() { setOrientation(query.matches ? 'portrait' : 'landscape'); }
    update();
    query.addListener(update);
    return ()=>query.removeListener(update);
  },[view.layout,context.orientation]);
  if (view.layout === 'slots') {
    const target = context.orientation || orientation;
    const occupied = Object.keys(view.slots).filter(key=>view.slots[key].some(slot=>slot.widgetId));
    const side = occupied.includes(target) ? target : occupied[0] || Object.keys(view.slots)[0];
    const slots = view.slots[side];
    return <section ref={host} className="custom-view standard-board handoff-board" aria-label={view.name}>
      <h1>{view.name}</h1><div className={'widget-grid layout-board authored-'+side}>
        {slots.map(slot=>{
          const widget = view.widgets.find(w=>w.id===slot.widgetId);
          if (!widget) return null;
          const [width,height] = slotDimensions(slot,side);
          const position = {...slot,width,height};
          const expanded = interactive && widget.id===selected;
          return <WidgetTile key={widget.id} widget={widget} context={context} position={position} portrait={position} expanded={expanded}
            onExpand={interactive ? ()=>setSelected(expanded ? null : widget.id) : undefined}/>;
        })}
      </div></section>;
  }
  return null;
}
