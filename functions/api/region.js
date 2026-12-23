// Return only coarse geography. Never cache a visitor's region for other users.
export function getRegion(request) {
  const { country, regionCode } = request.cf || {};
  const code = (regionCode || '').toUpperCase().replace(/^IN-/, '');
  const region = !country || ['XX', 'T1'].includes(country) ? 'unknown'
    : country !== 'IN' ? 'outside'
    : /^[A-Z]{2}$/.test(code) ? code : 'unknown';
  return region;
}

export function onRequestGet({ request }) {
  return Response.json({ region: getRegion(request) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
