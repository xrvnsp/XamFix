import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { onRequest } from '../functions/api/analytics.js';

function setup() {
  const db = new DatabaseSync(':memory:');
  for (const file of ['002_visit_counts', '003_analytics'])
    db.exec(
      readFileSync(
        new URL('../migrations/' + file + '.sql', import.meta.url),
        'utf8',
      ),
    );
  const env = {
    FEEDBACK: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return {
          bind(...args) {
            return {
              run: () => stmt.run(...args),
              all: () => ({ results: stmt.all(...args) }),
              first: () => stmt.get(...args),
            };
          },
        };
      },
    },
  };
  const origin = 'https://xamfix.pages.dev';
  const call = async (body, query = '', site = origin) => {
    const request = new Request(origin + '/api/analytics' + query, {
      method: body ? 'POST' : 'GET',
      headers: { origin: site, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    request.cf = { country: 'IN', regionCode: 'TN' };
    return onRequest({ env, request });
  };
  return { db, call };
}
test('D1 analytics minimizes fields, tracks sessions and only returns new rows on refresh', async () => {
  const { db, call } = setup();
  const view = {
    eventType: 'page_view',
    sessionId: 'xf_test_visitor',
    mode: 'funding',
    device: 'Mobile',
    source: 'WhatsApp',
    comment: 'never store',
    region: 'KA',
  };
  assert.equal((await call(view, '', 'https://other.example')).status, 403);
  assert.equal((await call({ ...view, eventType: 'other' })).status, 400);
  assert.equal((await call(view)).status, 201);
  for (let i = 0; i < 2; i++) await call({ ...view, eventType: 'heartbeat' });
  const first = await (await call()).json();
  assert.equal(first.active, 1);
  assert.equal(first.rows.length, 1);
  assert.equal(first.rows[0].region, 'TN');
  assert.equal(first.rows[0].source, 'WhatsApp');
  assert.equal(JSON.stringify(first).includes(view.sessionId), false);
  assert.equal(JSON.stringify(first).includes(view.comment), false);
  await call({
    ...view,
    eventType: 'download_single',
    examId: 'neet-pg',
    mode: 'photo',
  });
  const next = await (await call(null, '?after=' + first.cursor)).json();
  assert.equal(next.rows.length, 1);
  assert.match(next.rows[0].examName, /NEET/);
  assert.equal(next.rows[0].sessionId, first.rows[0].sessionId);
  db.exec('UPDATE active_visitors SET seen=0');
  const last = await (await call(null, '?after=' + next.cursor)).json();
  assert.equal(last.active, 0);
  assert.equal(last.rows.length, 0);
  db.close();
});
test('pagination, rolling cutoff and prior visit counts remain separate', async () => {
  const { db, call } = setup();
  const insert = db.prepare(
    "INSERT INTO analytics_events(ts,event_type,session_tag,mode,region,exam_name,source,device,browser) VALUES(?,'page_view','anon','photo','TN','','Direct','Mobile','Chrome')",
  );
  insert.run(0);
  for (let i = 0; i < 501; i++) insert.run(Date.now());
  db.prepare(
    "INSERT INTO visit_counts(minute,mode,region,visits) VALUES(?,'funding','TN',3)",
  ).run(Math.floor(Date.now() / 60000));
  const first = await (await call(null, '?period=24h')).json();
  assert.equal(first.more, true);
  assert.equal(first.rows.length, 500);
  const next = await (
    await call(null, '?period=24h&after=' + first.cursor)
  ).json();
  assert.equal(next.more, false);
  assert.equal(next.rows.length, 1);
  assert.equal(next.previous[0].visits, 3);
  const all = await (await call(null, '?period=all')).json();
  assert.equal(all.rows[0].ts, 0);
  db.close();
});
