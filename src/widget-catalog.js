import { citiesFitSize } from './widgets/clock/capacity.js';
import { validSlotPlan } from './layout-catalog.js';
import { validPosition } from './board-layout.js';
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
  current: {
    'Big value': ['S','M','L','W','XL','F','compact','wide'],
    'Hourly chart': ['M','L','W','XL','F','compact','wide'],
    '7-day list': ['M','L','W','XL','F','compact','wide'],
    Ambient: ['F'],
  },
  calendar: { Schedule: ['M', 'L', 'W', 'XL', 'F'], Date: ['S', 'M'], Month: ['L', 'XL', 'F'], Week: ['L', 'XL', 'F'], Timeline: ['W','XL','F'], 'Week agenda':['L','XL','F'] },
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

export function newWidget(type) {
  const spec = widgetCatalog[type];
  return { id: instanceId(), type, size: spec.sizes[0], seconds: spec.intervals[0], motion: spec.motions[0] };
}

export function validWidgetInstance(widget) {
  if (typeof widget?.type !== 'string' || !Object.hasOwn(widgetCatalog, widget.type)
    || typeof widget.id !== 'string' || !/^w-[a-f0-9]{32}$/.test(widget.id) || !validPosition(widget.position)) return false;
  if (widget.connectionId !== undefined && (widget.type !== 'todo' || typeof widget.connectionId !== 'string'
    || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(widget.connectionId))) return false;
  if (widget.listId !== undefined && (widget.type !== 'list' || typeof widget.listId !== 'string' || !widget.listId || widget.listId.length > 120)) return false;
  if (widget.personId !== undefined && (!['calendar','list'].includes(widget.type) || typeof widget.personId !== 'string'
    || !widget.personId || widget.personId.length > 120)) return false;
  const spec = widgetCatalog[widget.type];
  return validWidgetSettings(widget.settings,spec.settings) && allowedSizes(widget).includes(widget.size)
    && spec.intervals.includes(widget.seconds) && spec.motions.includes(widget.motion);
}

export function validCustomViews(views) {
  if (!Array.isArray(views) || views.length > 12) return false;
  const ids = new Set();
  const instances = new Set();
  return views.every(view => {
    if (view?.layout !== 'slots' || typeof view.id !== 'string' || !/^view-[a-z0-9-]{1,40}$/.test(view.id)
      || ids.has(view.id) || typeof view.name !== 'string' || !view.name.trim() || view.name.length > 60 || !validSlotPlan(view)) return false;
    ids.add(view.id);
    return view.widgets.every(widget => {
      if (!validWidgetInstance(widget) || instances.has(widget.id)) return false;
      instances.add(widget.id);
      return true;
    });
  });
}

export function validWidgetLibrary(library) {
  if (library === undefined) return true;
  if (!library || typeof library !== 'object' || Array.isArray(library)) return false;
  return Object.entries(library).every(([type,version])=>
    Object.hasOwn(widgetCatalog,type) && typeof version==='string' && /^\d{1,8}\.\d{1,8}\.\d{1,8}$/.test(version));
}
