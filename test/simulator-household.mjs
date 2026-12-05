// Serves an isolated household to the Apple TV Simulator. Both clients use HTTPS.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'node:https';
import { preview } from 'vite';

const [fixture] = process.argv.slice(2);
if (!fixture) throw new Error('Pass an empty temporary directory with the fixture TLS key and certificate.');
const data = join(fixture, 'household');
await mkdir(data, { mode: 0o700 });
await writeFile(join(data, 'planner-code.txt'), 'SIMULATOR-HOUSEHOLD-ONLY', { mode: 0o600 });
process.env.HOME_DISPLAY_DATA_DIR = data;
process.env.HOME_DISPLAY_ORIGIN = 'https://127.0.0.1:18443';
// Mount the project's Vite preview middleware on HTTPS/1.1, the same HTTP
// semantics it receives behind the supported TLS-terminating proxy.
const app = await preview({ preview: { host: '127.0.0.1', port: 0 } });
await new Promise(resolve => app.httpServer.close(resolve));
const tls = { key: await readFile(join(fixture, 'server.key')), cert: await readFile(join(fixture, 'server.pem')) };
createServer(tls, app.middlewares).listen(18443, '127.0.0.1');
