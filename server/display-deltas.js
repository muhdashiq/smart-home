// One small entry per recently active display. Hashes describe only values already
// projected for that device. Eviction or a cold start falls back to a full snapshot.
const maxBaselines = 64;
const encoder = new TextEncoder();

async function fingerprints(projection) {
  const fields = Object.entries(projection).filter(([key]) => key !== 'revision');
  const entries = await Promise.all(fields.map(async ([key, value]) => {
    const bytes = encoder.encode(JSON.stringify(value));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return [key, Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('')];
  }));
  return Object.fromEntries(entries);
}

export class DisplayBaselines {
  entries = new Map();

  forget(device) {
    this.entries.delete(device);
  }

  async response(device, scope, report, readProjection) {
    const previous = this.entries.get(device);
    const matches = previous && previous.scope === scope && previous.token === report.baseline
      && String(previous.revision) === report.since;
    const projection = readProjection(matches ? report.since : null);
    if (!projection) return { unchanged: true, baseline: previous.token };

    // Install the new baseline before yielding so a later sync or revocation wins.
    // Concurrent readers of the same snapshot share the same token.
    const revision = projection.revision;
    let current = previous;
    if (!current || current.scope !== scope || current.revision !== revision) {
      current = { scope, revision, token: crypto.randomUUID(), hashes: fingerprints(projection) };
      this.entries.delete(device);
      this.entries.set(device, current);
      if (this.entries.size > maxBaselines) this.entries.delete(this.entries.keys().next().value);
    }

    const hashes = await current.hashes;
    if (matches && revision === previous.revision + 1) {
      const prior = await previous.hashes;
      // Losing an entire field (for example a removed board) calls for a reset.
      if (Object.keys(prior).every(key => Object.hasOwn(hashes, key))) {
        const changes = Object.fromEntries(Object.keys(hashes)
          .filter(key => prior[key] !== hashes[key]).map(key => [key, projection[key]]));
        return { revision, baseline: current.token, delta: { base: previous.token, since: previous.revision, changes } };
      }
    }
    return { ...projection, baseline: current.token };
  }
}
