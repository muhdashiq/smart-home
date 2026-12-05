export const hostApiVersion = 1;
const sizes = ['compact', 'wide', 'full', 'S', 'M', 'L', 'W', 'XL', 'F'];
const motions = ['none', 'fade', 'slide'];
const capabilities = ['weather', 'tasks', 'people', 'photos', 'events', 'sharedItems', 'completedSharedItems', 'shopping'];

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function list(values, accepts, minimum = 1) {
  return Array.isArray(values) && values.length >= minimum && values.length <= 32
    && new Set(values).size === values.length && values.every(accepts);
}

export function validateManifest(manifest) {
  if (!record(manifest)) throw new Error('Expected a widget manifest object.');
  const { packageId, version, hostApi, title, settings } = manifest;
  if (typeof packageId !== 'string' || !/^[a-z][a-z0-9-]{0,47}\/[a-z][a-z0-9-]{0,47}$/.test(packageId)) throw new Error('Use publisher/widget for packageId.');
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) throw new Error('Use a numeric major.minor.patch version.');
  if (!Number.isSafeInteger(hostApi?.min) || !Number.isSafeInteger(hostApi.max) || hostApi.min < 1
    || hostApi.min > hostApiVersion || hostApi.max < hostApiVersion) throw new Error('Widget requires an incompatible host API.');
  if (typeof title !== 'string' || !title.trim() || title.length > 80) throw new Error('Provide a widget title of up to 80 characters.');
  for (const [field, limit] of [['description', 200], ['source', 80]]) {
    const value = manifest[field];
    if (typeof value !== 'string' || !value.trim() || value.length > limit) {
      throw new Error('Provide widget ' + field + ' of up to ' + limit + ' characters.');
    }
  }
  if (!list(manifest.sizes, size => sizes.includes(size))) throw new Error('Invalid widget sizes.');
  if (!list(manifest.intervals, n => Number.isInteger(n) && n >= 1 && n <= 86400)) throw new Error('Invalid update intervals.');
  if (!list(manifest.motions, motion => motions.includes(motion))) throw new Error('Invalid transitions.');
  if (!list(manifest.capabilities, capability => capabilities.includes(capability), 0)) throw new Error('Invalid data capabilities.');
  if (!record(settings) || Object.keys(settings).length > 16) throw new Error('Expected a settings schema.');
  for (const [key, field] of Object.entries(settings)) {
    if (!/^[a-z][a-zA-Z0-9]{0,39}$/.test(key) || Object.hasOwn(Object.prototype, key)
      || !field || !validField(field) || typeof field.label !== 'string' || !field.label.trim() || field.label.length > 80) {
      throw new Error('Invalid setting: ' + key);
    }
  }
}

function validField(field) {
  if (field.type === 'text') return Number.isInteger(field.maxLength) && field.maxLength >= 1 && field.maxLength <= 500 && validValue(field, field.default);
  if (field.type === 'boolean') return typeof field.default === 'boolean';
  if (!list(field.options, item => typeof item === 'string' && item.length > 0 && item.length <= 80)) return false;
  if (field.type === 'choiceList') return Number.isInteger(field.maxItems) && field.maxItems > 0
    && field.maxItems <= field.options.length && validValue(field,field.default);
  return field.type === 'choice' && field.options.includes(field.default);
}

function validValue(field,value) {
  if (field.type === 'text') return typeof value === 'string' && value.length <= field.maxLength;
  if (field.type === 'boolean') return typeof value === 'boolean';
  if (field.type === 'choiceList') return list(value, item => field.options.includes(item), 0) && value.length <= field.maxItems;
  return field.options.includes(value);
}

export function validWidgetSettings(values,schema) {
  return values === undefined || (record(values) && Object.entries(values).every(([key,value]) =>
    Object.hasOwn(schema,key) && validValue(schema[key],value)));
}
