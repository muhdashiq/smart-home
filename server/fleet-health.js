const hour = 3600000;
const retention = 24 * hour;
const connectionTypes = ['slow-2g','2g','3g','4g'];

export function initializeHealth(sql) {
  sql.exec('CREATE TABLE IF NOT EXISTS fleet_health (device TEXT PRIMARY KEY, last INTEGER, boot INTEGER, connection TEXT, awake INTEGER)');
  sql.exec('CREATE TABLE IF NOT EXISTS fleet_activity (device TEXT, bucket INTEGER, awake INTEGER, PRIMARY KEY(device,bucket))');
}

export function recordHealth(sql, id, report, now) {
  const previous = sql.exec('SELECT last,awake FROM fleet_health WHERE device=?',id).toArray()[0];
  if (previous && now - previous.last < 30000) return;
  const boot = Number.isSafeInteger(report.boot) && report.boot > 0 && report.boot <= now ? report.boot : null;
  const connection = connectionTypes.includes(report.connection) ? report.connection : null;
  const elapsed = previous && previous.awake && now - previous.last < 90000 ? now - previous.last : 0;
  sql.exec('DELETE FROM fleet_activity WHERE bucket<?',Math.floor((now-retention)/hour));
  sql.exec(`INSERT INTO fleet_activity VALUES(?,?,?) ON CONFLICT(device,bucket)
    DO UPDATE SET awake=awake+excluded.awake`,id,Math.floor(now/hour),elapsed);
  sql.exec('INSERT OR REPLACE INTO fleet_health VALUES(?,?,?,?,?)',id,now,boot,connection,Number(report.mode === 'awake'));
}

export function fleetHealth(sql, now) {
  const records = sql.exec(`SELECT h.device,h.boot,h.connection,sum(a.awake) AS awake
    FROM fleet_health h LEFT JOIN fleet_activity a ON a.device=h.device AND a.bucket>=?
    GROUP BY h.device`,Math.floor(now/hour)-23).toArray();
  return new Map(records.map(({device,...health}) => [device,health]));
}
