// SecureStore limits vary by OS. Encode into bounded ASCII chunks, publish
// the new generation last, and preserve the old session if a write fails.
export function sessionStorage(store, newId) {
  // A refresh can overlap sign-out or session restoration. SecureStore exposes
  // individual writes; serialize operations on each regional key locally.
  const pending = new Map();
  function serialized(key, operation) {
    const before = pending.get(key) || Promise.resolve();
    const result = before.then(operation, operation);
    pending.set(key, result);
    return result.finally(() => {
      if (pending.get(key) === result) pending.delete(key);
    });
  }
  async function removeChunks(key, manifest) {
    if (!manifest) return;
    const { id, count } = JSON.parse(manifest);
    for (let i = 0; i < count; i++) await store.remove(key + '.' + id + '.' + i);
  }
  const operations = {
    async setItem(key, value) {
      const previous = await store.get(key);
      const encoded = encodeURIComponent(value);
      const id = newId();
      const count = Math.max(1, Math.ceil(encoded.length / 1500));
      let written = 0;
      try {
        for (; written < count; written++) {
          await store.set(key + '.' + id + '.' + written, encoded.slice(written * 1500, (written + 1) * 1500));
        }
        await store.set(key, JSON.stringify({ id, count }));
      } catch (error) {
        await removeChunks(key, JSON.stringify({ id, count: written }));
        throw error;
      }
      await removeChunks(key, previous);
    },
    async getItem(key) {
      const manifest = await store.get(key);
      if (!manifest) return null;
      const { id, count } = JSON.parse(manifest);
      const chunks = [];
      for (let i = 0; i < count; i++) {
        const part = await store.get(key + '.' + id + '.' + i);
        if (part === null) return null;
        chunks.push(part);
      }
      return decodeURIComponent(chunks.join(''));
    },
    async removeItem(key) {
      const manifest = await store.get(key);
      await store.remove(key);
      await removeChunks(key, manifest);
    },
  };
  return {
    setItem: (key, value) => serialized(key, () => operations.setItem(key, value)),
    getItem: (key) => serialized(key, () => operations.getItem(key)),
    removeItem: (key) => serialized(key, () => operations.removeItem(key)),
  };
}
