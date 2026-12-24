import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const database = '9eee0466-49ad-4eca-a63d-a60a00339a4f';
const root =
  'https://firestore.googleapis.com/v1/projects/xamfix-analytics/databases/(default)/documents/';
const digest = (value) => createHash('sha256').update(value).digest('hex');
const query = (sql, ...params) => ({ sql, params });
export const schema = query(`CREATE TABLE IF NOT EXISTS firestore_archive (
  doc TEXT PRIMARY KEY, collection TEXT NOT NULL, payload TEXT NOT NULL,
  matched INTEGER NOT NULL DEFAULT 0, imported INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID`);

function d1(batch) {
  const cf = join(
    process.env.APPDATA,
    'npm',
    'node_modules',
    'cf',
    'bin',
    'cf',
  );
  const result = JSON.parse(
    execFileSync(
      process.execPath,
      [cf, 'd1', 'query', database, '--batch', JSON.stringify(batch)],
      { encoding: 'utf8', windowsHide: true, maxBuffer: 8000000 },
    ),
  );
  if (result.length !== batch.length || result.some((r) => !r.success))
    throw Error('D1 batch failed');
  return result.map((r) => r.results);
}
async function read(collection) {
  const docs = new Map();
  const params = new URLSearchParams({ pageSize: '500' });
  for (const key of [
    'site',
    'eventType',
    'sessionId',
    'timestamp',
    'lastSeen',
    'mode',
    'region',
    'device',
    'browser',
    'source',
    'examName',
    'examId',
    'coreId',
    'slotKind',
    'page',
  ])
    params.append('mask.fieldPaths', key);
  do {
    const res = await fetch(root + collection + '?' + params, {
      cache: 'no-store',
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw Error('Firestore ' + collection + ' HTTP ' + res.status);
    const page = await res.json();
    for (const doc of page.documents || []) {
      const row = normalize(doc, collection);
      if (row) docs.set(row.id, row);
    }
    if (!page.nextPageToken) return [...docs.values()];
    params.set('pageToken', page.nextPageToken);
  } while (params.has('pageToken'));
  return [...docs.values()];
}
export function normalize(doc, collection) {
  const field = (k) =>
    doc.fields?.[k]?.stringValue ?? doc.fields?.[k]?.timestampValue ?? '';
  if (field('site') && field('site') !== 'xamfix') return null;
  const id = digest(doc.name);
  const session =
    field('sessionId') ||
    (collection === 'active_sessions' ? doc.name.split('/').pop() : '');
  const ts = Date.parse(
    field('timestamp') || field('lastSeen') || doc.createTime || doc.updateTime,
  );
  if (!Number.isFinite(ts)) throw Error('Invalid Firestore timestamp');
  const data = {
    ts,
    session: session ? digest(session).slice(0, 16) : '',
    event: field('eventType'),
    mode: field('mode'),
    region: field('region') || 'unknown',
    exam: field('examName'),
    examId: field('examId'),
    core: field('coreId'),
    slot: field('slotKind'),
    source: field('source'),
    device: field('device'),
    browser: field('browser'),
    page: field('page').split(/[?#]/)[0],
  };
  if (collection === 'analytics_events' && !data.event)
    throw Error('Event missing type');
  return { id, collection, data };
}
export function statements({ id, collection, data: d }) {
  const batch = [
    query(
      'INSERT OR IGNORE INTO firestore_archive(doc,collection,payload) VALUES(?,?,?)',
      id,
      collection,
      JSON.stringify(d),
    ),
  ];
  if (collection === 'analytics_events') {
    const pending =
      'SELECT 1 FROM firestore_archive WHERE doc=? AND imported=0';
    if (d.event === 'page_view') {
      // Old clients wrote to both stores. Match at most one counter per event.
      const key = [
        Math.floor(d.ts / 60000),
        d.mode === 'funding' ? 'funding' : 'studio',
        d.region,
      ];
      batch.push(
        query(
          'UPDATE firestore_archive SET matched=1 WHERE doc=? AND imported=0 AND EXISTS(SELECT 1 FROM visit_counts WHERE minute=? AND mode=? AND region=? AND visits>0)',
          id,
          ...key,
        ),
      );
      batch.push(
        query(
          'UPDATE visit_counts SET visits=visits-1 WHERE minute=? AND mode=? AND region=? AND visits>0 AND EXISTS(' +
            pending +
            ' AND matched=1)',
          ...key,
          id,
        ),
      );
    }
    batch.push(
      query(
        'INSERT INTO analytics_events(ts,event_type,session_tag,mode,region,exam_name,source,device,browser) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(' +
          pending +
          ')',
        d.ts,
        d.event,
        d.session,
        d.mode,
        d.region,
        d.exam,
        d.source,
        d.device,
        d.browser,
        id,
      ),
    );
    if (
      ['funding_helpful', 'funding_more_grants', 'funding_incorrect'].includes(
        d.event,
      )
    ) {
      batch.push(
        query(
          "INSERT OR IGNORE INTO feedback(visitor,grant_id,vote,region,comment,created) SELECT ?, 'directory', ?, ?, '', ? WHERE EXISTS(" +
            pending +
            ')',
          'legacy_' + id,
          d.event.slice(8),
          d.region,
          d.ts,
          id,
        ),
      );
    }
  }
  batch.push(
    query(
      'UPDATE firestore_archive SET imported=1 WHERE doc=? AND imported=0',
      id,
    ),
  );
  return batch;
}
async function main() {
  const events = await read('analytics_events');
  const sessions = await read('active_sessions');
  const all = [...events, ...sessions];
  const views = events.filter((r) => r.data.event === 'page_view');
  const unique = (rows) =>
    new Set(rows.map((r) => r.data.session).filter(Boolean)).size;
  console.log(
    JSON.stringify({
      events: events.length,
      sessionRecords: sessions.length,
      views: views.length,
      viewSessions: unique(views),
      allSessions: unique(events),
      fundingViews: views.filter((r) => r.data.mode === 'funding').length,
      byType: events.reduce((a, r) => {
        a[r.data.event] = (a[r.data.event] || 0) + 1;
        return a;
      }, Object.create(null)),
    }),
  );
  if (!events.length)
    throw Error('No events found. Verify the source before importing.');
  if (!process.argv.includes('--apply')) return;
  const before = d1([
    schema,
    query('SELECT count(*) n FROM analytics_events'),
    query(
      "SELECT count(*) n FROM firestore_archive WHERE imported=1 AND collection='analytics_events'",
    ),
  ]);
  let batch = [];
  for (const row of all) {
    const next = statements(row);
    if (batch.length && JSON.stringify([...batch, ...next]).length > 17000) {
      d1(batch);
      batch = [];
    }
    batch.push(...next);
  }
  if (batch.length) d1(batch);
  const [summary, live] = d1([
    query(
      'SELECT collection,count(*) n,sum(imported) imported,sum(matched) matched FROM firestore_archive GROUP BY collection',
    ),
    query('SELECT count(*) n FROM analytics_events'),
  ]);
  console.log(JSON.stringify({ summary, live }));
  const imported = summary.find(
    (r) => r.collection === 'analytics_events',
  )?.imported;
  if (
    imported !== events.length ||
    Number(
      summary.find((r) => r.collection === 'active_sessions')?.imported || 0,
    ) !== sessions.length ||
    live[0].n - before[1][0].n < imported - before[2][0].n
  )
    throw Error('Reconcile archive counts before marking complete');
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((e) => {
    console.error(
      e.message.startsWith('Command failed')
        ? 'Cloudflare CLI failed. Verify authentication and batch status.'
        : e.message,
    );
    process.exitCode = 1;
  });
}
