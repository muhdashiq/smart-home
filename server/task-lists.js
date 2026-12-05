export const familyList = { id: 'family', title: 'Family tasks', visibility: 'family', owner: '' };

export function migrateLists(state) {
  const lists = state.lists?.length ? state.lists : [familyList];
  return { ...state, lists, tasks: state.tasks.map(task => task.listId ? task : { ...task, listId: familyList.id }) };
}

export function plannerView(state, member = '') {
  const lists = state.lists.filter(list => list.visibility === 'family' || (member && list.owner === member));
  const visible = new Set(lists.map(list => list.id));
  const events = state.events.filter(event => event.visibility !== 'private' || (member && event.ownerId === member));
  return { ...state, events, member, lists, tasks: state.tasks.filter(task => visible.has(task.listId)) };
}

// Combine just the caller's editable projection with the private rows held by the server.
export function mergeLists(current, candidate, member) {
  const view = plannerView(current, member);
  if (candidate.member !== undefined && candidate.member !== member) return null;
  const incoming = candidate.lists ?? view.lists;
  if (!Array.isArray(incoming) || incoming.length > 1000) return null;
  const existing = new Map(current.lists.map(list => [list.id, list]));
  const allowed = new Set(view.lists.map(list => list.id));
  const ids = new Set();
  const lists = [];
  for (const list of incoming) {
    if (!list || typeof list.id !== 'string' || !list.id || ids.has(list.id)
      || typeof list.title !== 'string' || !list.title.trim() || list.title.length > 120
      || !['personal', 'family'].includes(list.visibility)) return null;
    const old = existing.get(list.id);
    if (old && (!allowed.has(list.id) || list.owner !== old.owner || list.title !== old.title
      || (old.visibility !== list.visibility && !(old.owner === member && member)))) return null;
    if (!old && ((!member && list.visibility === 'personal') || list.owner !== member)) return null;
    ids.add(list.id);
    lists.push({ id: list.id, title: list.title.trim(), owner: list.owner, visibility: list.visibility });
  }
  if (view.lists.some(list => !ids.has(list.id))) return null;
  const hiddenTasks = current.tasks.filter(task => !allowed.has(task.listId));
  const taskIds = new Set(hiddenTasks.map(task => task.id));
  const oldTasks = new Map(view.tasks.map(task => [task.id, task]));
  const tasks = [];
  for (const row of candidate.tasks) {
    const listId = row.listId ?? oldTasks.get(row.id)?.listId ?? familyList.id;
    if (!ids.has(listId) || taskIds.has(row.id) || (oldTasks.has(row.id) && oldTasks.get(row.id).listId !== listId)) return null;
    taskIds.add(row.id);
    tasks.push({ ...row, listId });
  }
  lists.push(...current.lists.filter(list => !allowed.has(list.id)));
  tasks.push(...hiddenTasks);
  if (lists.length > 1000 || tasks.length > 1000) return null;
  const oldEvents = new Map(current.events.map(event => [event.id, event]));
  const events = current.events.filter(event => event.visibility === 'private' && event.ownerId !== member);
  const eventIds = new Set(events.map(event => event.id));
  for (const row of candidate.events) {
    const old = oldEvents.get(row.id);
    if (eventIds.has(row.id) || (row.visibility && !['shared', 'private'].includes(row.visibility))) return null;
    if (old?.ownerId && old.ownerId !== member && row.visibility !== old.visibility) return null;
    if (row.visibility === 'private' && !member) return null;
    eventIds.add(row.id);
    const event = { ...row };
    delete event.ownerId;
    if (old?.ownerId || (!old && member) || row.visibility === 'private') event.ownerId = old?.ownerId || member;
    events.push(event);
  }
  if (events.length > 1000) return null;
  if (member) {
    if (JSON.stringify(current.people) !== JSON.stringify(candidate.people)) return null;
    // Members can compose boards inside profiles. Only an operator can manage the device settings.
    const deviceFields = ({ views, customViews, widgets, familyTiles, widgetLibrary, ...device }) => device;
    if (JSON.stringify(current.displays.map(deviceFields)) !== JSON.stringify(candidate.displays.map(deviceFields))) return null;
  }
  return { lists, tasks, events };
}
