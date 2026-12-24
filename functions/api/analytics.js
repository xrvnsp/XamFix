import { getRegion } from './region.js';
import { MEDICAL_EXAMS } from '../../src/data/exams.ts';

const events = new Set([
  'page_view',
  'exam_select',
  'download_single',
  'download_kit_zip',
  'pdf_download',
  'ai_cutout',
  'tour_open',
  'share_template',
]);
const exams = new Map(MEDICAL_EXAMS.map((e) => [e.id, e.name]));
exams.set('counselling-pdf', 'Counselling PDF');
const examNames = new Set(exams.values());
const sources = [
  'Direct',
  'WhatsApp',
  'Telegram',
  'Instagram',
  'Reddit',
  'Google Search',
  'GitHub',
];
const browsers = [
  'Instagram In-App',
  'WhatsApp In-App',
  'Telegram In-App',
  'Edge',
  'Opera',
  'Chrome',
  'Firefox',
  'Safari',
];
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
async function tagFor(id) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(id),
  );
  return [...new Uint8Array(bytes, 0, 8)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function record(request, db, now) {
  if (
    request.headers.get('Origin') !== new URL(request.url).origin ||
    !request.headers.get('Content-Type')?.startsWith('application/json')
  )
    return reply({}, 403);
  if (Number(request.headers.get('Content-Length')) > 2048)
    return reply({}, 413);
  const body = await request.json().catch(() => null);
  if (
    !body ||
    typeof body.sessionId !== 'string' ||
    !/^xf_[a-z0-9_-]{6,64}$/i.test(body.sessionId)
  )
    return reply({}, 400);
  const tag = await tagFor(body.sessionId);
  if (body.eventType === 'heartbeat') {
    await db
      .prepare(
        'INSERT INTO active_visitors(tag,seen) VALUES(?,?) ON CONFLICT(tag) DO UPDATE SET seen=excluded.seen',
      )
      .bind(tag, now)
      .run();
    // Stagger housekeeping across sessions and never remove analytics history.
    if (tag.endsWith('0')) {
      await db
        .prepare('DELETE FROM active_visitors WHERE seen<?')
        .bind(now - 120000)
        .run();
    }
    return reply({ ok: true });
  }
  if (!events.has(body.eventType)) return reply({}, 400);
  const mode = ['funding', 'photo', 'pdf', 'whatsapp'].includes(body.mode)
    ? body.mode
    : 'studio';
  const exam =
    exams.get(body.examId) ||
    (examNames.has(body.examName) ? body.examName : '');
  const device = ['Desktop', 'Mobile', 'Tablet'].includes(body.device)
    ? body.device
    : 'Unknown';
  const browser = browsers.includes(body.browser) ? body.browser : 'Browser';
  const source = sources.includes(body.source) ? body.source : 'Referral';
  await db
    .prepare(
      'INSERT INTO analytics_events(ts,event_type,session_tag,mode,region,exam_name,source,device,browser) VALUES(?,?,?,?,?,?,?,?,?)',
    )
    .bind(
      now,
      body.eventType,
      tag,
      mode,
      body.eventType === 'page_view' ? getRegion(request) : '',
      exam,
      source,
      device,
      browser,
    )
    .run();
  return reply({ ok: true }, 201);
}

async function report(url, db, now) {
  const period = url.searchParams.get('period');
  const since =
    period === 'all' ? 0 : now - (period === '24h' ? 1 : 7) * 86400000;
  const after = Number(url.searchParams.get('after') || 0);
  if (!Number.isSafeInteger(after) || after < 0) return reply({}, 400);
  // First load uses the time index. Polls seek directly past the previous id.
  const fields =
    'id,ts,event_type AS eventType,session_tag AS sessionId,mode,region,exam_name AS examName,source,device,browser';
  const query = after
    ? db
        .prepare(
          'SELECT ' +
            fields +
            ' FROM analytics_events WHERE id>? AND ts>=? ORDER BY id LIMIT 501',
        )
        .bind(after, since)
    : db
        .prepare(
          'SELECT ' +
            fields +
            ' FROM analytics_events INDEXED BY analytics_time WHERE ts>=? ORDER BY id LIMIT 501',
        )
        .bind(since);
  const { results } = await query.all();
  const rows = results.slice(0, 500);
  const cursor = rows.at(-1)?.id ?? after;
  if (results.length > 500) return reply({ rows, cursor, more: true });
  const active = await db
    .prepare('SELECT count(*) AS n FROM active_visitors WHERE seen>=?')
    .bind(now - 120000)
    .first();
  const previous = await db
    .prepare(
      'SELECT mode,region,sum(visits) AS visits,min(minute)*60000 AS ts FROM visit_counts WHERE minute>=? GROUP BY mode,region',
    )
    .bind(Math.ceil(since / 60000))
    .all();
  return reply({
    rows,
    cursor,
    more: false,
    active: active.n,
    previous: previous.results,
  });
}

export async function onRequest({ request, env }) {
  const db = env.FEEDBACK;
  if (!db) return reply({}, 503);
  const now = Date.now();
  if (request.method === 'POST') return record(request, db, now);
  if (request.method === 'GET') return report(new URL(request.url), db, now);
  return reply({}, 405);
}
