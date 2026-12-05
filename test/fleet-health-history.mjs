import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fleetHealth, initializeHealth, recordHealth } from '../server/fleet-health.js';

const db = new DatabaseSync(':memory:');
const sql = { exec(query,...args) {
  const rows = db.prepare(query).all(...args);
  return { toArray: () => rows };
} };
const hour = 3600000;
const time = Date.UTC(2026,10,14,12);
const minute = 60000;
try {
  db.exec('CREATE TABLE fleet_health (device TEXT PRIMARY KEY,last INTEGER,boot INTEGER,connection TEXT,awake INTEGER)');
  db.exec('CREATE TABLE fleet_activity (device TEXT,bucket INTEGER,awake INTEGER,PRIMARY KEY(device,bucket))');
  sql.exec('INSERT INTO fleet_health VALUES(?,?,?,?,?)','older',time-4*hour,null,'4g',0);
  sql.exec('INSERT INTO fleet_activity VALUES(?,?,?)','older',Math.floor(time/hour)-4,12*minute);
  initializeHealth(sql);
  initializeHealth(sql);
  const old = fleetHealth(sql,time).get('older');
  assert.equal(old.awake,12*minute);
  assert.ok(old.history.every(([awake,night]) => !awake && !night));

  function report(offset,mode,boot=time-hour) {
    recordHealth(sql,'kitchen',{mode,boot,connection:'4g'},time+offset);
  }
  report(-minute,'awake');
  report(0,'awake');
  report(minute,'sleep');
  report(2*minute,'sleep');
  report(40*minute,'awake'); // no extrapolation across missing reports
  report(41*minute,'awake',time+40.5*minute); // reboot
  const recent = fleetHealth(sql,time+41*minute).get('kitchen');
  assert.equal(recent.awake,2*minute);
  assert.deepEqual(recent.history.reduce(([a,b],[awake,night]) => [a+awake,b+night],[0,0]),[2*minute,minute]);
  assert.equal(recent.history[47][0],0);
  const cropped = fleetHealth(sql,time+24*hour+minute/2).get('kitchen');
  assert.equal(cropped.awake,minute/2);
  assert.equal(cropped.history[0][1],minute);
  assert.deepEqual(fleetHealth(sql,time+25*hour).get('kitchen').history,Array.from({length:48},() => [0,0]));
  console.log('Passed health-history migration, hour boundaries, rolling expiry, missed reports, and reboot gaps.');
} finally {
  db.close();
}
