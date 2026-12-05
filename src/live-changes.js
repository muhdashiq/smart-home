// Notifications contain no household data. Every refresh reads an authorized snapshot.
export function subscribeChanges(transport, refresh) {
  let socket;
  let retry;
  let closed = false;
  if (transport === 'events' && window.EventSource) {
    const events = new EventSource('/api/household/display-events');
    events.onmessage = event => { if (event.data === 'refresh') refresh(); };
    return () => events.close();
  }
  function connect() {
    if (closed || transport !== 'websocket' || !window.WebSocket) return;
    const url = new URL('/api/household/display-live', window.location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    try { socket = new WebSocket(url); } catch { return; }
    socket.onopen = refresh;
    socket.onmessage = event => { if (event.data === 'refresh') refresh(); };
    socket.onclose = () => { if (!closed) retry = window.setTimeout(connect, 30000); };
  }
  connect();
  return () => { closed = true; window.clearTimeout(retry); socket?.close(); };
}
