import clock from './widgets/clock/manifest.json' with { type: 'json' };
import otherManifests from './widget-manifests.json' with { type: 'json' };
import { validateManifest, validWidgetSettings } from './widget-manifest.js';

export const widgetCatalog = { clock, ...otherManifests };
const packages = new Set();
for (const manifest of Object.values(widgetCatalog)) {
  validateManifest(manifest);
  if (packages.has(manifest.packageId)) throw new Error('Duplicate widget package: ' + manifest.packageId);
  packages.add(manifest.packageId);
}

function instanceId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return 'w-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function upgradeDisplayInstances(display) {
  if (!display.customViews) return display;
  return { ...display, customViews: display.customViews.map(view => ({
    ...view, widgets: view.widgets.map(widget => widget.id ? widget : { ...widget, id: instanceId() }),
  })) };
}

export function newWidget(type) {
  const spec = widgetCatalog[type];
  return { id: instanceId(), type, size: spec.sizes[0], seconds: spec.intervals[0], motion: spec.motions[0] };
}

export function validCustomViews(views) {
  if (!Array.isArray(views) || views.length > 12) return false;
  const ids = new Set();
  const instances = new Set();
  return views.every(view => {
    if (!view || typeof view.id !== 'string' || !/^view-[a-z0-9-]{1,40}$/.test(view.id) || ids.has(view.id)) return false;
    ids.add(view.id);
    return typeof view.name === 'string' && view.name.trim().length > 0 && view.name.length <= 60
      && ['grid', 'stack'].includes(view.layout) && Array.isArray(view.widgets)
      && view.widgets.length > 0 && view.widgets.length <= 12 && view.widgets.every(widget => {
        if (typeof widget?.type !== 'string' || !Object.hasOwn(widgetCatalog, widget.type)) return false;
        if (widget.id !== undefined) {
          if (typeof widget.id !== 'string' || !/^w-[a-f0-9]{32}$/.test(widget.id) || instances.has(widget.id)) return false;
          instances.add(widget.id);
        }
        if (widget.connectionId !== undefined && (widget.type !== 'todo' || !widget.id || typeof widget.connectionId !== 'string'
          || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(widget.connectionId))) return false;
        const spec = widgetCatalog[widget.type];
        if (!validWidgetSettings(widget.settings, spec.settings)) return false;
        return spec.sizes.includes(widget.size) && spec.intervals.includes(widget.seconds) && spec.motions.includes(widget.motion);
      });
  });
}
