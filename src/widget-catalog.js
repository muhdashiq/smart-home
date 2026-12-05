import { citiesFitSize } from './widgets/clock/capacity.js';
import { boardFits, validPosition, widgetLimit } from './board-layout.js';
import * as registrations from './widget-packages.js';
import { validateManifest, validWidgetSettings } from './widget-manifest.js';

export function createWidgetCatalog(registrations) {
  const packages = new Set();
  for (const [type, manifest] of Object.entries(registrations)) {
    if (!/^[a-z][a-z0-9-]{0,47}$/.test(type) || Object.hasOwn(Object.prototype, type)) {
      throw new Error('Invalid widget type: ' + type);
    }
    validateManifest(manifest);
    if (packages.has(manifest.packageId)) throw new Error('Duplicate widget package: ' + manifest.packageId);
    packages.add(manifest.packageId);
  }
  return registrations;
}

export const widgetCatalog = createWidgetCatalog(registrations);

export const compatibleModes = {
  calendar: { Schedule: ['M', 'L', 'W', 'XL', 'F'], Date: ['S', 'M'], Month: ['L', 'XL', 'F'], Week: ['L', 'XL', 'F'] },
};

export function allowedSizes(widget) {
  const spec = widgetCatalog[widget.type];
  if (widget.type === 'clock') return spec.sizes.filter(size => citiesFitSize(widget.settings, size));
  return compatibleModes[widget.type]?.[widget.settings?.mode || spec.settings.mode?.default] || spec.sizes;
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
      && ['board', 'grid', 'stack'].includes(view.layout) && Array.isArray(view.widgets)
      && (view.layout === 'board' || view.widgets.length > 0) && view.widgets.length <= widgetLimit(view.layout) && view.widgets.every(widget => {
        if (typeof widget?.type !== 'string' || !Object.hasOwn(widgetCatalog, widget.type)) return false;
        if (widget.id !== undefined) {
          if (typeof widget.id !== 'string' || !/^w-[a-f0-9]{32}$/.test(widget.id) || instances.has(widget.id)) return false;
          instances.add(widget.id);
        }
        if (widget.connectionId !== undefined && (widget.type !== 'todo' || !widget.id || typeof widget.connectionId !== 'string'
          || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(widget.connectionId))) return false;
        if (!validPosition(widget.position)) return false;
        if (widget.listId !== undefined && (widget.type !== 'list' || typeof widget.listId !== 'string' || !widget.listId || widget.listId.length > 120)) return false;
        const spec = widgetCatalog[widget.type];
        if (!validWidgetSettings(widget.settings, spec.settings)) return false;
        return allowedSizes(widget).includes(widget.size) && spec.intervals.includes(widget.seconds) && spec.motions.includes(widget.motion);
      }) && (view.layout !== 'board' || boardFits(view.widgets));
  });
}
