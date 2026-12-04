export function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Privacy settings on some displays disable local storage.
  }
}

export function householdRequest(action, method = 'GET', body) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, '/api/household/' + action);
    request.timeout = 10000;
    request.onload = () => {
      let result;
      try { result = JSON.parse(request.responseText); } catch { result = {}; }
      if (request.status >= 200 && request.status < 300) {
        resolve(result);
      } else {
        reject(Object.assign(new Error(result.error || 'Home Display cannot reach the household server.'), { status: request.status }));
      }
    };
    request.onerror = request.ontimeout = () => reject(new Error('Home Display cannot reach the household server.'));
    if (body) request.setRequestHeader('Content-Type', 'application/json');
    request.send(body ? JSON.stringify(body) : null);
  });
}

export function makeId() {
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => ('0' + byte.toString(16)).slice(-2)).join('');
}

export function householdDate(timeZone, today = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  if (!formatter.formatToParts) {
    const [month, day, year] = formatter.format(today).split('/');
    return [year, month, day].join('-');
  }
  const parts = formatter.formatToParts(today);
  const get = (name) => parts.find((part) => part.type === name).value;
  return [get('year'), get('month'), get('day')].join('-');
}

export function completeTask(task, personId, completedAt = new Date().toISOString()) {
  const entry = { due: task.due, completedAt, personId };
  const history = [...(task.history || []), entry];
  if (!task.due || !['daily', 'weekdays', 'weekly', 'monthly'].includes(task.repeat)) {
    return { ...task, completedAt, history };
  }
  const [year, month, day] = task.due.split('-').map(Number);
  const anchor = task.anchorDay || day;
  let next;
  if (task.repeat === 'monthly') {
    const finalDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    next = new Date(Date.UTC(year, month, Math.min(anchor, finalDay)));
  } else {
    next = new Date(Date.UTC(year, month - 1, day + (task.repeat === 'weekly' ? 7 : 1)));
    if (task.repeat === 'weekdays') {
      if (next.getUTCDay() === 6) next.setUTCDate(next.getUTCDate() + 2);
      if (next.getUTCDay() === 0) next.setUTCDate(next.getUTCDate() + 1);
    }
  }
  return { ...task, due: next.toISOString().slice(0, 10), anchorDay: anchor, history };
}
