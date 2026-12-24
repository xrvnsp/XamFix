import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import {
  normalize,
  statements,
  schema,
} from '../scripts/migrate-firestore.mjs';

test('repeated migration preserves live rows and avoids overlapping page counts', () => {
  const db = new DatabaseSync(':memory:');
  for (const file of ['001_feedback', '002_visit_counts', '003_analytics'])
    db.exec(
      readFileSync(
        new URL('../migrations/' + file + '.sql', import.meta.url),
        'utf8',
      ),
    );
  db.exec(schema.sql);
  db.exec("INSERT INTO visit_counts VALUES(1,'studio','HR',1)");
  db.exec(
    "INSERT INTO analytics_events(ts,event_type,session_tag,mode,region,exam_name,source,device,browser) VALUES(1000000,'page_view','new','photo','TN','','Direct','Mobile','Chrome')",
  );
  const make = (name, event, collection = 'analytics_events') =>
    normalize(
      {
        name,
        createTime: '1970-01-01T00:01:15Z',
        fields: {
          eventType: { stringValue: event },
          sessionId: { stringValue: 'private_id' },
          page: { stringValue: '/path?q=private' },
          region: { stringValue: 'HR' },
        },
      },
      collection,
    );
  const rows = [
    make('v1', 'page_view'),
    make('v2', 'page_view'),
    make('feedback', 'funding_helpful'),
    make('s1', '', 'active_sessions'),
  ];
  for (let i = 0; i < 2; i++)
    for (const row of rows)
      for (const q of statements(row)) db.prepare(q.sql).run(...q.params);
  const count = (table) =>
    db.prepare('SELECT count(*) n FROM ' + table).get().n;
  assert.equal(count('firestore_archive'), 4);
  assert.equal(count('feedback'), 1);
  assert.equal(count('analytics_events'), 4);
  assert.equal(count('active_visitors'), 0);
  assert.equal(
    db.prepare('SELECT sum(matched) n FROM firestore_archive').get().n,
    1,
  );
  assert.equal(db.prepare('SELECT sum(visits) n FROM visit_counts').get().n, 0);
  assert(
    !JSON.stringify(
      db.prepare('SELECT * FROM firestore_archive').all(),
    ).includes('private'),
  );
  db.close();
});
