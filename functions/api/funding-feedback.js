import { grants } from '../../src/funding/catalogue.ts';
import { getRegion } from './region.js';

const subjects = new Map([
  ['directory', 'Funding directory'],
  ...grants.map((g) => [g.id, g.agency + ' · ' + g.name]),
]);
const votes = ['helpful', 'more_grants', 'incorrect'];
const reply = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
async function hash(value) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');
}
function equalHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function onRequest({ request, env }) {
  const db = env.FEEDBACK;
  if (!db) return reply({ error: 'Feedback unavailable' }, 503);
  const url = new URL(request.url);
  if (request.method === 'POST') {
    if (
      request.headers.get('Origin') !== url.origin ||
      !request.headers.get('Content-Type')?.startsWith('application/json')
    )
      return reply({}, 403);
    if (Number(request.headers.get('Content-Length')) > 6000)
      return reply({}, 413);
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 6000) return reply({}, 413);
    let body = null;
    try {
      body = JSON.parse(raw);
    } catch {
      body = null;
    }
    if (
      !body ||
      !subjects.has(body.subject) ||
      !votes.includes(body.vote) ||
      typeof body.comment !== 'string' ||
      body.comment.length > 800 ||
      typeof body.visitor !== 'string' ||
      !/^[a-f0-9-]{36}$/i.test(body.visitor)
    )
      return reply({}, 400);
    const result = await db
      .prepare(
        'INSERT INTO feedback(visitor,grant_id,vote,region,comment,created) VALUES(?,?,?,?,?,?) ON CONFLICT(visitor,grant_id) DO NOTHING',
      )
      .bind(
        await hash(body.visitor),
        body.subject,
        body.vote,
        getRegion(request),
        body.comment.trim(),
        Date.now(),
      )
      .run();
    return reply(
      { saved: !!result.meta.changes },
      result.meta.changes ? 201 : 409,
    );
  }
  if (request.method !== 'GET') return reply({}, 405);
  const period = url.searchParams.get('period');
  const since =
    period === 'all' ? 0 : Date.now() - (period === '24h' ? 1 : 7) * 86400000;
  if (url.searchParams.has('comments')) {
    const key = request.headers.get('X-Feedback-Key');
    if (
      !key ||
      !env.FEEDBACK_ACCESS_HASH ||
      !equalHex(await hash(key), env.FEEDBACK_ACCESS_HASH.toLowerCase())
    )
      return reply({}, 403);
    const subject = url.searchParams.get('subject') || '';
    if (subject && !subjects.has(subject)) return reply({}, 400);
    const vote = url.searchParams.get('vote') || '';
    if (vote && !votes.includes(vote)) return reply({}, 400);
    const cursor =
      Number(url.searchParams.get('before')) || Number.MAX_SAFE_INTEGER;
    const { results } = await db
      .prepare(
        "SELECT rowid AS id,created,grant_id AS subject,vote,comment FROM feedback WHERE created>=? AND rowid<? AND comment<>'' AND (?='' OR grant_id=?) AND (?='' OR vote=?) ORDER BY rowid DESC LIMIT 31",
      )
      .bind(since, cursor, subject, subject, vote, vote)
      .all();
    return reply({ comments: results.slice(0, 30), more: results.length > 30 });
  }
  const { results } = await db
    .prepare(
      "SELECT date(created/1000,'unixepoch','+330 minutes') AS day, grant_id AS subject, region,vote,count(*) AS n FROM feedback WHERE created>=? GROUP BY day,grant_id,region,vote",
    )
    .bind(since)
    .all();
  return reply({ rows: results, subjects: Object.fromEntries(subjects) });
}
