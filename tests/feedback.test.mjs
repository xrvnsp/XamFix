import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { onRequest } from '../functions/api/funding-feedback.js';

test('feedback enforces uniqueness per browser and subject while keeping comments private', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec(
    readFileSync(
      new URL('../migrations/001_feedback.sql', import.meta.url),
      'utf8',
    ),
  );
  const env = {
    FEEDBACK_ACCESS_HASH: createHash('sha256').update('test-key').digest('hex'),
    FEEDBACK: {
      prepare(sql) {
        const stmt = db.prepare(sql);
        return {
          bind(...args) {
            return {
              run: () => ({ meta: stmt.run(...args) }),
              all: () => ({ results: stmt.all(...args) }),
            };
          },
        };
      },
    },
  };
  const origin = 'https://example.test';
  const call = (query = '', key = '', body) => {
    const request = new Request(origin + '/api/funding-feedback' + query, {
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        'X-Feedback-Key': key,
      },
      method: body ? 'POST' : 'GET',
      body: JSON.stringify(body),
    });
    request.cf = { country: 'IN', regionCode: 'IN-TN' };
    return onRequest({ env, request });
  };
  const payload = {
    subject: 'directory',
    visitor: crypto.randomUUID(),
    vote: 'helpful',
    comment: 'private example',
  };
  const post = (changes) => call('', '', { ...payload, ...changes });
  assert.equal(
    (
      await onRequest({
        env: {},
        request: new Request(origin + '/api/funding-feedback'),
      })
    ).status,
    503,
  );
  assert.equal(
    (
      await onRequest({
        env,
        request: new Request(origin + '/api/funding-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await call('', '', {
        ...payload,
        comment: 'x'.repeat(6100),
      })
    ).status,
    413,
  );
  assert.equal((await post()).status, 201);
  assert.equal((await post({ vote: 'incorrect' })).status, 409);
  assert.equal((await post({ subject: 'icmr-anveshan-small' })).status, 201);
  assert.equal(
    (
      await post({
        visitor: crypto.randomUUID(),
        vote: 'incorrect',
        comment: 'deadline updated',
      })
    ).status,
    201,
  );
  assert.equal((await post({ subject: 'not-a-grant' })).status, 400);
  assert.equal((await post({ comment: 'a'.repeat(801) })).status, 400);
  const report = await (await call()).json();
  assert.equal(report.rows.length, 3);
  assert.equal(report.rows[0].region, 'TN');
  assert(!JSON.stringify(report).includes('private example'));
  assert(!JSON.stringify(report).includes('deadline updated'));
  assert.equal((await call('?comments=1')).status, 403);
  assert.equal((await call('?comments=1', 'wrong')).status, 403);
  assert.equal((await call('?comments=1&vote=bad', 'test-key')).status, 400);
  const response = await call('?comments=1&subject=directory', 'test-key');
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  const page = await response.json();
  assert.equal(page.comments.length, 2);
  assert.equal(page.comments[0].comment, 'deadline updated');
  assert.equal(page.comments[1].comment, payload.comment);
  assert.equal(page.more, false);
  const flagged = await (
    await call('?comments=1&subject=directory&vote=incorrect', 'test-key')
  ).json();
  assert.equal(flagged.comments.length, 1);
  assert.equal(flagged.comments[0].comment, 'deadline updated');
  db.close();
});
