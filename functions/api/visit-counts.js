import { getRegion } from './region.js';

const reply = (body, status = 200) => Response.json(body, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

// Keep counts only. The dashboard uses a single data source at a time.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const minute = Math.floor(Date.now() / 60000);
  const db = env.FEEDBACK;
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) return reply({}, 403);
    const region = getRegion(request);
    const mode = url.searchParams.get('mode') === 'funding' ? 'funding' : 'studio';
    await db.prepare(
      'INSERT INTO visit_counts(minute, mode, region) VALUES(?,?,?) ON CONFLICT(minute,mode,region) DO UPDATE SET visits=visits+1'
    ).bind(minute, mode, region).run();
    return reply({ region });
  }
  if (request.method !== 'GET') return reply({}, 405);
  const period = url.searchParams.get('period');
  const start = period === 'all' ? 0 : minute - (period === '24h' ? 1440 : 10080) + 1;
  const { results } = await db.prepare(
    'SELECT mode,region,sum(visits) AS visits,min(minute) AS first FROM visit_counts WHERE minute>=? GROUP BY mode,region'
  ).bind(start).all();
  return reply({ rows: results });
}
