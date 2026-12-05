const hour = 3600000;
const retention = 24 * hour;
const bucketSize = hour / 2;
const connectionTypes = ['slow-2g','2g','3g','4g'];

export function initializeHealth(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS fleet_health (device TEXT PRIMARY KEY, last INTEGER, boot INTEGER, connection TEXT, awake INTEGER)');
  sql.exec('CREATE TABLE IF NOT EXISTS fleet_activity (device TEXT, bucket INTEGER, awake INTEGER, periods TEXT, PRIMARY KEY(device,bucket))');
  if (!sql.exec('PRAGMA table_info(fleet_activity)').toArray().some(column => column.name === 'periods')) {
    sql.exec('ALTER TABLE fleet_activity ADD COLUMN periods TEXT');
    // Older zero values also represented check-ins without a reported mode.
    sql.exec('UPDATE fleet_health SET awake=NULL WHERE awake=0');
  }
}

function appendObservation(sql, id, start, end, awake) {
  while (start < end) {
    const hourIndex = Math.floor(start / hour);
    const stop = Math.min(end, (hourIndex + 1) * hour);
    const previous = sql.exec('SELECT periods FROM fleet_activity WHERE device=? AND bucket=?',id,hourIndex).toArray()[0];
    const periods = JSON.parse(previous?.periods || '[]');
    const last = periods.at(-1);
    if (last?.[1] === start && last[2] === awake) last[1] = stop;
    else periods.push([start,stop,awake]);
    sql.exec(`INSERT INTO fleet_activity(device,bucket,awake,periods) VALUES(?,?,?,?) ON CONFLICT(device,bucket)
      DO UPDATE SET awake=awake+excluded.awake, periods=excluded.periods`,
      id,hourIndex,awake ? stop-start : 0,JSON.stringify(periods));
    start = stop;
  }
}

export function recordHealth(sql, id, report, now) {
  const previous = sql.exec('SELECT last,awake,boot FROM fleet_health WHERE device=?',id).toArray()[0];
  const mode = report.mode === 'awake' ? 1 : report.mode === 'sleep' ? 0 : null;
  const elapsed = previous ? now-previous.last : null;
  if (previous && (elapsed < 5000 || (mode === previous.awake && elapsed < 30000))) return;
  const boot = Number.isSafeInteger(report.boot) && report.boot > 0 && report.boot <= now ? report.boot : null;
  const connection = connectionTypes.includes(report.connection) ? report.connection : null;
  sql.exec('DELETE FROM fleet_activity WHERE bucket<?',Math.floor((now-retention)/hour));
  if (previous?.awake != null && elapsed < 90000 && !(boot && boot > previous.last)) {
    appendObservation(sql,id,previous.last,now,previous.awake);
  }
  sql.exec('INSERT OR REPLACE INTO fleet_health VALUES(?,?,?,?,?)',id,now,boot,connection,mode);
}

export function fleetHealth(sql, now) {
  const start = now-retention;
  const health = new Map(sql.exec('SELECT device,boot,connection FROM fleet_health').toArray().map(({device,...info}) =>
    [device,{...info,awake:0,historyStart:start,history:Array.from({length:48},() => [0,0])}]));
  const records = sql.exec('SELECT device,bucket,awake,periods FROM fleet_activity WHERE bucket>=?',Math.floor(start/hour)).toArray();
  for (const record of records) {
    const device = health.get(record.device);
    if (!device) continue;
    const periods = JSON.parse(record.periods || '[]');
    let legacyAwake = record.awake;
    for (const [from,to,awake] of periods) {
      if (awake) legacyAwake -= to-from;
      const end = Math.min(now,to);
      let cursor = Math.max(start,from);
      while (cursor < end) {
        const segment = Math.floor((cursor-start)/bucketSize);
        const stop = Math.min(end,start+(segment+1)*bucketSize);
        device.history[segment][awake ? 0 : 1] += stop-cursor;
        if (awake) device.awake += stop-cursor;
        cursor = stop;
      }
    }
    // Preserve whole-hour totals from before the history migration. Their
    // positions within the hour were never recorded.
    if (record.bucket*hour >= start) device.awake += Math.max(0,legacyAwake);
  }
  return health;
}
