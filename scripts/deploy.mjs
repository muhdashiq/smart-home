import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
  '.webmanifest': 'application/manifest+json',
};

export async function collectAssets(directory = 'dist') {
  const assets = new Map();
  async function visit(prefix) {
    for (const entry of await readdir(join(directory, prefix), { withFileTypes: true })) {
      const path = prefix + '/' + entry.name;
      if (entry.isDirectory()) {
        await visit(path);
      } else if (entry.isFile()) {
        const content = await readFile(join(directory, path));
        const hash = createHash('sha256').update(content).digest('hex').slice(0, 32);
        assets.set(path, { content, hash, size: content.length });
      }
    }
  }
  await visit('');
  if (!assets.has('/index.html')) throw new Error('Build the dashboard before deploying.');
  return assets;
}

export function assetManifest(assets) {
  return Object.fromEntries([...assets].map(([path, { hash, size }]) => [path, { hash, size }]));
}

async function request(path, { token, method = 'GET', body }) {
  const headers = { Authorization: 'Bearer ' + token };
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const response = await fetch('https://api.cloudflare.com/client/v4' + path, {
    method, headers, body, signal: AbortSignal.timeout(60_000),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    const codes = data.errors?.map(({ code }) => code).join(', ');
    throw new Error(`Cloudflare ${method} ${path} failed (HTTP ${response.status}${codes ? ', code ' + codes : ''}).`);
  }
  return data.result;
}

export async function uploadAssets(accountId, assets, session) {
  const byHash = new Map([...assets].map(([path, asset]) => [asset.hash, { path, ...asset }]));
  let completion = session.buckets.length ? undefined : session.jwt;
  for (const bucket of session.buckets) {
    const form = new FormData();
    for (const hash of bucket) {
      const asset = byHash.get(hash);
      if (!asset) throw new Error('Cloudflare requested an asset outside the build.');
      const type = mime[extname(asset.path)] || 'application/octet-stream';
      form.append(hash, new Blob([asset.content.toString('base64')], { type }), hash);
    }
    const result = await request(`/accounts/${accountId}/workers/assets/upload?base64=true`, {
      token: session.jwt, method: 'POST', body: form,
    });
    if (result?.jwt) completion = result.jwt;
  }
  if (!completion) throw new Error('Cloudflare did not confirm the asset upload.');
  return completion;
}

export function releaseMetadata(runtime, completion) {
  return {
    main_module: 'worker.mjs',
    compatibility_date: runtime.compatibility_date,
    compatibility_flags: runtime.compatibility_flags || [],
    usage_model: runtime.usage_model,
    keep_bindings: ['secret_text', 'durable_object_namespace'],
    bindings: [{ name: 'ASSETS', type: 'assets' }],
    assets: {
      jwt: completion,
      config: {
        not_found_handling: runtime.assets.not_found_handling,
        run_worker_first: runtime.assets.raw_run_worker_first,
      },
    },
    annotations: { 'workers/message': 'Deploy tested Home Display build' },
  };
}

async function deploy() {
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
  if (!account || !token) throw new Error('Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.');
  const path = `/accounts/${account}/workers/scripts/home-display`;
  const read = suffix => request(path + suffix, { token });
  const post = (suffix, body) => request(path + suffix, { token, method: 'POST', body });
  const activeVersion = async () => {
    const { deployments } = await read('/deployments');
    const [active, other] = deployments[0]?.versions || [];
    if (!active || other || active.percentage !== 100) {
      throw new Error('Home Display must have one active version before this workflow can deploy.');
    }
    return active.version_id;
  };

  const [assets, worker, previousId] = await Promise.all([
    collectAssets(), readFile('.worker-build/worker.mjs'), activeVersion(),
  ]);
  const previous = (await read('/versions/' + previousId)).resources;
  const session = await post('/assets-upload-session', { manifest: assetManifest(assets) });
  const completion = await uploadAssets(account, assets, session);
  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(releaseMetadata(previous.script_runtime, completion))], { type: 'application/json' }));
  form.append('worker.mjs', new Blob([worker], { type: 'application/javascript+module' }), 'worker.mjs');
  const version = await post('/versions', form);
  const candidate = (await read('/versions/' + version.id)).resources;
  if (JSON.stringify(previous.bindings) !== JSON.stringify(candidate.bindings)
      || JSON.stringify(previous.script_runtime) !== JSON.stringify(candidate.script_runtime)) {
    throw new Error('The candidate version changed production bindings or runtime configuration.');
  }
  if (await activeVersion() !== previousId) {
    throw new Error('Production changed during the build. Rerun the deployment.');
  }
  const deployment = await post('/deployments', {
    strategy: 'percentage',
    // Pairing invokes RPC methods introduced by the same Worker release.
    code_update_strategy: { mode: 'immediate' },
    versions: [{ version_id: version.id, percentage: 100 }],
  });
  console.log(`Deployed Worker version ${version.number} (${version.id}), deployment ${deployment.id}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await deploy();
}
