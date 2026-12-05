import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { makeSlotBoard, suggestedFill } from '../src/slot-boards.js';

const dir = await mkdtemp(join(tmpdir(), 'home-display-pairing-boards-'));
process.env.HOME_DISPLAY_DATA_DIR = dir;
const server = await createServer({ logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] }, server: { host: '127.0.0.1', port: 0 } });
try {
  await server.listen();
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
  async function post(path, body, cookie, expected = 200) {
    const response = await fetch(origin + '/api/household/' + path, {
      method: 'POST', headers: { origin, 'content-type': 'application/json', ...(cookie && { cookie }) },
      body: JSON.stringify(body || {}),
    });
    const json = await response.json();
    assert.equal(response.status, expected, path + ' · ' + (json.error || response.status));
    return { json, cookie: response.headers.get('set-cookie')?.split(';')[0] };
  }
  const { json: challenge } = await post('pair-start');
  const code = (await readFile(join(dir, 'planner-code.txt'), 'utf8')).trim();
  const { cookie: operator } = await post('unlock', { code });
  const { json: lookup } = await post('pair-lookup', { shortCode: challenge.shortCode }, operator);
  assert.equal(lookup.id, challenge.id);
  const boards = ['kitchen', 'ambient-portrait'].map(template => {
    let board = makeSlotBoard(template);
    for (const side of Object.keys(board.slots)) board = suggestedFill(board, side);
    return board;
  });
  boards[0].name = 'Breakfast';
  boards[1].widgets[0].settings = { mode: 'Analog' };
  const claim = { id: challenge.id, boards, name: 'Kitchen TV', room: 'Kitchen', theme: 'ocean' };
  await post('pair-approve', { ...claim, boards: [boards[0], boards[0]] }, operator, 400);
  await post('pair-approve', { ...claim, profileId: 'default' }, operator, 400);
  await post('pair-approve', claim, operator);
  await post('pair-approve', claim, operator, 410);
  const { cookie: display } = await post('pair-poll', challenge);
  const { json: snapshot } = await post('display-sync', {}, display);
  assert.deepEqual(snapshot.screen.views, boards.map(board => board.id));
  assert.deepEqual(snapshot.screen.customViews, JSON.parse(JSON.stringify(boards)));
  assert.equal(snapshot.screen.theme, 'ocean');
  const { json: cancelled } = await post('pair-start');
  await post('pair-cancel', { id: cancelled.id }, operator);
  await post('pair-approve', { ...claim, id: cancelled.id }, operator, 410);
  console.log('Passed multi-board claim validation, cancellation, replay and paired display delivery.');
} finally {
  await server.close();
  await rm(dir, { recursive: true, force: true });
}
