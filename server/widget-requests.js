import { editorialCatalog } from '../src/editorial-catalog.js';
import { widgetCatalog } from '../src/widget-catalog.js';
import { approveLibrary } from '../src/widget-library.js';

const catalog = new Map(editorialCatalog.flatMap(group => group.items.map(item => [item.name,item])));
for (const [type,spec] of Object.entries(widgetCatalog)) {
  if (!catalog.has(spec.title)) catalog.set(spec.title,{name:spec.title,type});
}

export function initWidgetRequests(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS widget_requests (profile TEXT, person TEXT, name TEXT, PRIMARY KEY(profile,person,name))');
}

export function widgetRequests(service,member,input) {
  const sql = service.ctx.storage.sql;
  const state = service.read();
  const profile = state.displays.find(p => p.id === input?.profile);
  if (!profile) return {status:404,body:{error:'Board profile unavailable.'}};
  const item = catalog.get(input.name);
  if (input.action === 'request' && member && item) {
    sql.exec('INSERT OR IGNORE INTO widget_requests VALUES(?,?,?)',profile.id,member,item.name);
  } else if (['install','dismiss'].includes(input.action) && !member && item) {
    if (typeof input.person !== 'string' || !sql.exec('SELECT 1 FROM widget_requests WHERE profile=? AND name=? AND person=?',profile.id,item.name,input.person).toArray().length)
      return {status:409,body:{error:'This request has already been handled.'}};
    if (input.action === 'install' && profile.widgetLibrary?.[item.type] && profile.widgetLibrary[item.type] !== widgetCatalog[item.type]?.version)
      return {status:409,body:{error:'Review the pending update in Updates first.'}};
    if (input.action === 'install' && !item.type) return {status:400,body:{error:'This widget has no available package.'}};
    if (input.action === 'install') {
      const library = {...profile.widgetLibrary,[item.type]:widgetCatalog[item.type].version};
      state.displays = state.displays.map(p => p.id === profile.id ? approveLibrary(p,library) : p);
      service.store(state);
      service.notifyDisplays();
    }
    sql.exec('DELETE FROM widget_requests WHERE profile=? AND name=? AND person=?',profile.id,item.name,input.person);
  } else if (input.action !== 'list') return {status:403,body:{error:'This library action is unavailable.'}};
  const rows = sql.exec('SELECT name, person FROM widget_requests WHERE profile=? ORDER BY name,person',profile.id).toArray();
  return {status:200,body:{requests:rows.filter(row => !member || row.person === member).flatMap(row => {
    const person = state.people.find(p => p.id === row.person);
    return person ? [{...row, personName:person.name, available:!!catalog.get(row.name)?.type}] : [];
  })}};
}
