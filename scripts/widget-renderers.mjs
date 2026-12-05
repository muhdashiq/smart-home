import { widgetCatalog } from '../src/widget-catalog.js';

// Only the browser build imports presentation code. The Worker uses the same
// registered manifests to validate a saved profile without bundling React.
export function widgetRenderers(catalog = widgetCatalog) {
  const id = 'virtual:widget-renderers';
  return {
    name: 'widget-renderers',
    resolveId(source) {
      if (source === id) return '\0' + id;
    },
    load(source) {
      if (source !== '\0' + id) return;
      const types = Object.keys(catalog);
      const imports = types.map((type, i) => `import Widget${i} from "/src/widgets/${type}/Widget.jsx";`);
      const entries = types.map((type, i) => JSON.stringify(type) + ': Widget' + i);
      return imports.join('\n') + '\nexport default {' + entries.join(', ') + '};';
    },
  };
}
