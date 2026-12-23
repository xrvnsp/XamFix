// Approximate placement keeps counts readable even for small territories.
const tiles = [
  '- - - JK LA',
  '- - PB HP',
  '- - CH HR UT',
  '- RJ - DL UP - - SK - AR',
  'GJ - MP - - BR - AS NL',
  'DH MH - CG JH WB ML MN',
  '- GA KA TG OD - TR MZ',
  '- - - AP',
  '- - KL TN PY - - AN',
  '- LD',
];
const names = {
  JK: 'Jammu and Kashmir',
  LA: 'Ladakh',
  PB: 'Punjab',
  HP: 'Himachal Pradesh',
  CH: 'Chandigarh',
  HR: 'Haryana',
  UT: 'Uttarakhand',
  RJ: 'Rajasthan',
  DL: 'Delhi',
  UP: 'Uttar Pradesh',
  SK: 'Sikkim',
  AR: 'Arunachal Pradesh',
  GJ: 'Gujarat',
  MP: 'Madhya Pradesh',
  BR: 'Bihar',
  AS: 'Assam',
  NL: 'Nagaland',
  DH: 'Dadra and Nagar Haveli and Daman and Diu',
  MH: 'Maharashtra',
  CG: 'Chhattisgarh',
  JH: 'Jharkhand',
  WB: 'West Bengal',
  ML: 'Meghalaya',
  MN: 'Manipur',
  GA: 'Goa',
  KA: 'Karnataka',
  TG: 'Telangana',
  OD: 'Odisha',
  TR: 'Tripura',
  MZ: 'Mizoram',
  AP: 'Andhra Pradesh',
  KL: 'Kerala',
  TN: 'Tamil Nadu',
  PY: 'Puducherry',
  AN: 'Andaman and Nicobar Islands',
  LD: 'Lakshadweep',
};
window.renderRegions = function renderRegions(events) {
  const funding = events.filter((e) => e.mode === 'funding');
  const votes = (type) =>
    funding.filter((e) => e.eventType === 'funding_' + type).length;
  const scope = document.getElementById('region-scope');
  scope.onchange = () => renderRegions(events);
  const views = (scope.value === 'all' ? events : funding).filter(
    (e) => e.eventType === 'page_view',
  );
  const counts = new Map();
  for (const view of views) {
    const code =
      { CT: 'CG', OR: 'OD', TS: 'TG', UK: 'UT', DN: 'DH', DD: 'DH' }[
        view.region
      ] || view.region;
    const key =
      Object.hasOwn(names, code) || code === 'outside' ? code : 'unknown';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const rows = Object.entries(names)
    .map(([code, name]) => ({ name, code, count: counts.get(code) || 0 }))
    .filter((row) => row.count)
    .sort((a, b) => b.count - a.count);
  const max = rows[0]?.count || 1;
  document.getElementById('region-meta').textContent =
    views.length +
    ' visits · ' +
    (counts.get('outside') || 0) +
    ' outside India · ' +
    (counts.get('unknown') || 0) +
    ' unknown or historical';
  document.getElementById('funding-votes').textContent =
    'Funding feedback · ' +
    votes('helpful') +
    ' helpful · ' +
    votes('more_grants') +
    ' want more grants · ' +
    votes('incorrect') +
    ' flagged information';
  const map = document.getElementById('region-map');
  map.replaceChildren();
  tiles.forEach((line, y) =>
    line.split(' ').forEach((code, x) => {
      if (code === '-') return;
      const n = counts.get(code) || 0;
      const cell = document.createElement('div');
      cell.style.cssText =
        'grid-area:' +
        (y + 1) +
        ' / ' +
        (x + 1) +
        ';border-radius:6px;text-align:center;padding:5px 0;background:rgba(45,212,191,' +
        (n ? 0.18 + (0.44 * n) / max : 0.045) +
        ')';
      cell.title = names[code] + ' · ' + n;
      cell.setAttribute('aria-label', cell.title);
      cell.append(
        code,
        document.createElement('br'),
        n.toLocaleString('en-IN'),
      );
      map.append(cell);
    }),
  );
  renderBarList('region-ranking', rows, 'cyan', 36);
};
