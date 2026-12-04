export function pairingId(url) {
  const match = /^#pair=([a-f0-9-]{36}\.\d{10}\.[a-f0-9]{64})$/.exec(url.hash);
  return url.origin === window.location.origin && /^\/planner\/?$/.test(url.pathname) ? match?.[1] : undefined;
}

export function pairingLabel(id) {
  return id.slice(0, 8).toUpperCase();
}
