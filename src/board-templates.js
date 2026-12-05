import { newWidget } from './widget-catalog.js';

export const templates = {
  Focus: [['calendar','XL'],['clock','M'],['list','M']],
  'Month planner': [['calendar','L',{mode:'Month'}],['list','L'],['clock','S'],['calendar','S',{mode:'Date'}],['clock','W',{city:'London'}]],
  Ambient: [['clock','F',{style:'Ambient'}]],
  Blank: [],
  'Flexible grid': [['clock','compact']],
};

export function makeBoard(template, name) {
  const widgets = templates[template].map(([type,size,settings]) => ({ ...newWidget(type), size, ...(settings ? {settings} : {}) }));
  const id = 'view-' + newWidget('clock').id.slice(2);
  return { id, name, layout: template === 'Flexible grid' ? 'grid' : 'board', widgets };
}
