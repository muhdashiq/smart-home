import { completeTask } from '../src/household.js';
import { sleepingAt } from '../src/display-settings.js';

// Read the authoritative task and profile again on every mutation, including undo.
export function changeDisplayedTask(state, profileId, input, deviceId, deviceName, nightOverride, appearance = {}) {
  const assigned = state.displays.find(screen => screen.id === profileId);
  const profile = assigned && { ...assigned, ...appearance };
  if (!profile || profile.touch && profile.touch !== 'full' || input.screen !== profileId
    || typeof input.completed !== 'boolean' || nightOverride === 'sleep'
    || (nightOverride !== 'wake' && sleepingAt(profile.sleep, new Date(), profile.timeZone || 'Asia/Kolkata'))) return null;
  const index = state.tasks.findIndex(task => task.id === input.id && task.showOnDisplay);
  const task = state.tasks[index];
  if (!task || !state.lists.some(list => list.id === task.listId && list.visibility === 'family')) return null;
  const last = task.history?.at(-1);
  if (input.completed) {
    if (task.completedAt || task.history?.some(entry => entry.deviceId === deviceId && entry.displayOperation === input.operation)) return state;
    if (task.repeat && (task.due || '') !== input.expectedDue) return state;
    const updated = completeTask(task, '');
    Object.assign(updated.history.at(-1), { deviceId, deviceName, displayOperation: input.operation });
    state.tasks[index] = updated;
  } else {
    if (last?.deviceId !== deviceId || !input.operation || last.displayOperation !== input.operation) return null;
    const updated = { ...task, history: task.history.slice(0, -1) };
    delete updated.completedAt;
    if (last.due != null) updated.due = last.due;
    state.tasks[index] = updated;
  }
  return state;
}
