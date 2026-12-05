import { layoutCatalog, namedSlots } from './layout-catalog.js';
import { newWidget, allowedSizes } from './widget-catalog.js';

const recommendations = {
  'family-hub': ['clock','cities','current','date','calendar','groceries'],
  'kitchen': ['weekAgenda','groceries','mealplan','timeline','clock'],
  'morning-brief': ['timeline','clock','routines','groceries','chores'],
  'big-picture': ['calendar','clock','current','groceries','list','binday','date','sunmoon','countdown'],
  'per-person': ['calendar','list','calendar','list','calendar','list'],
  'strips': ['timeline','clock','list','timer','forecast','cities'],
  'tiles': ['current','list','timer','date','note','clock','list','clock','date','note','list','timer','calendar','clock'],
  'photo-essentials': ['photos','list','clock','current','date','list','timer','note'],
  'study': ['month','timer','list','clock'], 'ambient':['clock'],
  'hallway':['clock','current','month','date','groceries','list'],
  'fridge-door':['clock','groceries','week'], 'kids-room':['calendar','list','calendar','forecast'],
  'desk':['month','clock','timer','list','date','current','calendar'],
  'ambient-portrait':['clock'],
  'family-hub-adaptation':['clock','current','cities','date','calendar','groceries'],
  'kitchen-adaptation':['clock','date','calendar','groceries','note','timer'],
  'morning-brief-adaptation':['timeline','clock','current','list','note','date','list'],
  'big-picture-adaptation':['calendar','clock','current','groceries','list','binday','date','sunmoon','countdown'],
  'per-person-adaptation':['clock','date','calendar','calendar','calendar','groceries'],
  'strips-adaptation':['timeline','list','forecast','clock','date','cities','timer'],
  'tiles-adaptation':['note','groceries','list','date','timer','current','clock','list','date','clock','timer','list','note'],
  'photo-essentials-adaptation':['photos','groceries','clock','current','date','timer','list'],
  'study-adaptation':['timer','month','clock','list','list'], 'ambient-adaptation':['clock'],
};
const aliases = { cities:['clock',{cities:['New York','Dubai','Tokyo']}], date:['calendar',{mode:'Date'}],
  weekAgenda:['calendar',{mode:'Week agenda'}], timeline:['calendar',{mode:'Timeline'}],
  month:['calendar',{mode:'Month'}], week:['calendar',{mode:'Week'}] };

export function makeSlotBoard(templateId) {
  const template = layoutCatalog[templateId];
  const slots = { [template.orientation]:namedSlots(templateId) };
  if (template.orientation === 'landscape') slots.portrait = namedSlots(templateId+'-adaptation');
  return { id:'view-'+newWidget('clock').id.slice(2), name:template.name, layout:'slots', templateId, slots, widgets:[] };
}

export function updateSlots(view, orientation, slots, additions = []) {
  const variants = { ...view.slots,[orientation]:slots };
  const used = new Set(Object.values(variants).flat().map(slot => slot.widgetId));
  return { ...view, slots:variants, widgets:[...view.widgets,...additions].filter(widget=>used.has(widget.id)) };
}

export function suggestedFill(view, orientation, people = [], permitted) {
  const key = layoutCatalog[view.templateId]?.orientation === 'landscape' && orientation === 'portrait'
    ? view.templateId+'-adaptation' : view.templateId;
  const suggestions = recommendations[key] || ['list','clock','date','current','timer','groceries'];
  const additions = [];
  const slots = view.slots[orientation].map((slot,index) => {
    if (slot.widgetId) return slot;
    const suggestion = suggestions[index%suggestions.length];
    const [type,settings] = aliases[suggestion] || [suggestion];
    let widget = { ...newWidget(type),size:slot.size,settings };
    if ((permitted && !permitted.has(type)) || !allowedSizes(widget).includes(slot.size)) widget = { ...newWidget('list'),size:slot.size };
    if (permitted && !permitted.has(widget.type)) return slot;
    const memberIndex = key==='per-person' ? Math.floor(index/2) : key==='per-person-adaptation' && index>=2 && index<=4 ? index-2 : -1;
    if (memberIndex>=0 && people[memberIndex]) widget.personId=people[memberIndex].id;
    additions.push(widget);
    return { ...slot,widgetId:widget.id };
  });
  return updateSlots(view,orientation,slots,additions);
}
