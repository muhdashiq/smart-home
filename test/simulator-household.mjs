// Serves an isolated household to the Apple TV Simulator. Both clients use HTTPS.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'node:https';
import { preview } from 'vite';
import { openCompanion } from './simulator-phone.mjs';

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
// These two fixture commands coordinate the app accessibility test with the
// isolated browser. All product changes go through the regular Companion UI.
let phone;
const server = createServer(tls, async (req, res) => {
  const pair = req.url === '/__fixture/phone/pair';
  const seconds = req.url === '/__fixture/phone/seconds';
  if (!pair && !seconds) return app.middlewares(req, res);
  if (req.method !== 'POST' || req.headers.origin !== process.env.HOME_DISPLAY_ORIGIN
      || req.headers['x-simulator-fixture'] !== 'ClockJourney') {
    res.writeHead(403).end();
    return;
  }
  try {
    let result;
    if (pair) {
      if (phone) throw new Error('The fixture already has a phone');
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 64) throw new Error('Unexpected pairing message');
      }
      const { code } = JSON.parse(body);
      if (!/^[A-Z2-9]{6}$/.test(code)) throw new Error('Expected the six-character code from the TV');
      phone = await openCompanion(fixture, process.env.HOME_DISPLAY_ORIGIN);
      result = await phone.pair(code);
      console.log('390px Companion approved the displayed code with the Ambient layout.');
    } else {
      if (!phone) throw new Error('Pair the display before editing the Clock');
      result = await phone.showSeconds();
      console.log('390px Companion published Show seconds through Widget settings.');
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500).end('Phone UI action failed');
  }
});
server.listen(18443, '127.0.0.1');
process.once('SIGTERM', () => { phone?.close(); process.exit(0); });
