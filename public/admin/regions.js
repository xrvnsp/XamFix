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

const geo = (id) => document.getElementById(id);
const mapSvg = geo('region-map');
const mapGroup = mapSvg.querySelector('g');
const number = (n) => n.toLocaleString('en-IN');
const colors = [
  '#203839',
  '#144d59',
  '#116d7a',
  '#129d99',
  '#39cca6',
  '#adffbd',
];
let selected = '',
  zoom = 1,
  rows = [],
  total = 0;
const frame = { x: -12, y: -12, width: 789, height: 816 };
const shapes = new Map();
// The combined bounds include Yanam and Karaikal. Anchor on the city
// polygon in india-paths.js instead of centring over the Bay of Bengal.
const city = { x: 303, y: 658, width: 0, height: 0 };
const marker = document.createElementNS(mapSvg.namespaceURI, 'g');
marker.setAttribute('aria-hidden', 'true');
marker.style.cursor = 'pointer';
marker.onclick = () => choose('PY');
marker.innerHTML =
  '<title>Puducherry (Pondicherry)</title><circle r="6" stroke="white" stroke-width="2"/><g pointer-events="none"><line x1="7" x2="25" stroke="white"/><rect x="24" y="-15" width="125" height="30" rx="7" fill="#102521"/><text x="34" y="6" fill="white" font-size="17">Puducherry</text></g>';
mapSvg.append(marker);

function fitMap() {
  marker.setAttribute(
    'transform',
    'translate(' + city.x + ' ' + city.y + ') scale(' + 1 / zoom + ')',
  );
  const box =
    selected === 'PY'
      ? city
      : selected
        ? shapes.get(selected).getBBox()
        : frame;
  const w = frame.width / zoom,
    h = frame.height / zoom;
  const center = (min, size, start, length, visible) =>
    Math.max(
      min,
      Math.min(min + size - visible, start + (length - visible) / 2),
    );
  const x = center(frame.x, frame.width, box.x, box.width, w);
  const y = center(frame.y, frame.height, box.y, box.height, h);
  mapSvg.setAttribute('viewBox', [x, y, w, h].join(' '));
  geo('geo-in').disabled = zoom >= 6;
  geo('geo-out').disabled = zoom <= 1;
}
function choose(code) {
  selected = selected === code ? '' : code;
  if (!selected) zoom = 1;
  fitMap();
  highlight();
}
function highlight() {
  const row = rows.find((r) => r.code === selected);
  const share =
    total && row
      ? ((row.count * 100) / total).toLocaleString('en-IN', {
          maximumFractionDigits: 1,
        })
      : 0;
  geo('geo-summary').innerHTML = row
    ? '<strong>' +
      row.name +
      '</strong><b>' +
      number(row.count) +
      '</b> ' +
      (row.count === 1 ? 'visit' : 'visits') +
      ' · ' +
      share +
      '% of mapped visits'
    : '<strong>India</strong><b>' +
      number(total) +
      '</b> mapped ' +
      (total === 1 ? 'visit' : 'visits') +
      ' · ' +
      rows.filter((r) => r.count).length +
      ' of 36 regions';
  for (const [code, path] of shapes)
    path.setAttribute('aria-pressed', String(selected === code));
  marker.querySelector('g').style.display = selected === 'PY' ? '' : 'none';
  marker
    .querySelector('circle')
    .setAttribute('fill', shapes.get('PY').getAttribute('fill') || colors[0]);
  if (selected && document.activeElement !== shapes.get(selected))
    mapGroup.append(shapes.get(selected));
  for (const button of geo('region-ranking').querySelectorAll('button'))
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.code === selected),
    );
}
function rank() {
  const query = geo('geo-find').value.toLowerCase().trim();
  const list = geo('region-ranking');
  const current = document.activeElement?.dataset.code;
  const scroll = list.scrollTop;
  list.replaceChildren();
  for (const r of rows) {
    if (
      !(r.name + ' ' + r.code + (r.code === 'PY' ? ' Pondicherry' : ''))
        .toLowerCase()
        .includes(query)
    )
      continue;
    const button = document.createElement('button');
    button.dataset.code = r.code;
    button.innerHTML =
      '<span>' +
      r.name +
      '</span><b>' +
      number(r.count) +
      '</b><i><em></em></i>';
    const bar = button.querySelector('em');
    bar.style.width = (100 * r.count) / (rows[0].count || 1) + '%';
    bar.style.background = r.color;
    button.onclick = () => choose(r.code);
    button.onpointerenter = () => shapes.get(r.code).classList.add('peek');
    button.onpointerleave = () => shapes.get(r.code).classList.remove('peek');
    list.append(button);
    if (current === r.code) button.focus({ preventScroll: true });
  }
  if (!list.children.length) list.textContent = 'No matching regions';
  list.scrollTop = scroll;
  highlight();
}
const tip = geo('geo-tip');
for (const [code, d] of Object.entries(window.indiaPaths)) {
  const path = document.createElementNS(mapSvg.namespaceURI, 'path');
  path.setAttribute('d', d);
  path.setAttribute('role', 'button');
  path.setAttribute('tabindex', '0');
  path.onclick = () => choose(code);
  path.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(code);
    }
  };
  path.onpointermove = (e) => {
    if (e.pointerType === 'touch') return;
    const rect = mapSvg.parentElement.getBoundingClientRect();
    tip.textContent = path.getAttribute('aria-label');
    tip.hidden = false;
    tip.style.left =
      Math.max(
        0,
        Math.min(rect.width - tip.offsetWidth, e.clientX - rect.left + 12),
      ) + 'px';
    tip.style.top =
      Math.max(0, e.clientY - rect.top - tip.offsetHeight - 10) + 'px';
  };
  path.onpointerleave = () => (tip.hidden = true);
  mapGroup.append(path);
  shapes.set(code, path);
}
geo('geo-find').oninput = rank;
geo('geo-in').onclick = () => {
  zoom = Math.min(6, zoom * 1.5);
  fitMap();
};
geo('geo-out').onclick = () => {
  zoom = Math.max(1, zoom / 1.5);
  fitMap();
};
geo('geo-reset').onclick = () => {
  selected = '';
  zoom = 1;
  geo('geo-find').value = '';
  rank();
  fitMap();
};

window.renderRegions = function renderRegions(events, unavailable = '', coverage = '') {
  const funding = events.filter((e) => e.mode === 'funding');
  const scope = geo('region-scope');
  scope.onchange = () => renderRegions(events, unavailable, coverage);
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
    counts.set(key, (counts.get(key) || 0) + (view.visits ?? 1));
  }
  rows = Object.entries(names)
    .map(([code, name]) => ({ code, name, count: counts.get(code) || 0 }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  total = rows.reduce((sum, row) => sum + row.count, 0);
  const max = rows[0].count;
  // A square-root scale keeps low-traffic states distinguishable.
  const ends = [
    ...new Set([0, 1, 2, 3, 4, 5].map((i) => Math.ceil(max * (i / 5) ** 2))),
  ];
  const shade = (i) =>
    i === 0 ? colors[0] : colors[Math.ceil((i * 5) / (ends.length - 1))];
  geo('geo-scale').innerHTML =
    ends
      .map((end, i) => {
        const start = i ? ends[i - 1] + 1 : 0;
        return (
          '<span><i style="background:' +
          shade(i) +
          '"></i>' +
          number(start) +
          (end > start ? '–' + number(end) : '') +
          '</span>'
        );
      })
      .join('') + ' visits';
  for (const r of rows) {
    const path = shapes.get(r.code);
    r.color = shade(ends.findIndex((end) => r.count <= end));
    path.setAttribute('fill', r.color);
    path.setAttribute(
      'aria-label',
      r.name + ' · ' + number(r.count) + (r.count === 1 ? ' visit' : ' visits'),
    );
    path.classList.remove('peek');
  }
  fitMap();
  rank();
  const visitTotal = views.reduce((n,view)=>n+(view.visits ?? 1),0);
  geo('region-meta').textContent = coverage +
    number(visitTotal) +
    (visitTotal === 1 ? ' total visit' : ' total visits') +
    ' · ' +
    number(counts.get('outside') || 0) +
    ' outside India · ' +
    number(counts.get('unknown') || 0) +
    ' unknown or historical';
  // Keep the outlines visible without presenting missing data as zero visits.
  const panel=geo('india');
  panel.classList.toggle('geo-unavailable',!!unavailable);
  mapSvg.toggleAttribute('inert',!!unavailable);
  scope.disabled=!!unavailable;
  if(unavailable){
    geo('region-meta').textContent=unavailable;
    geo('geo-summary').textContent='Regional visits unavailable';
    geo('region-ranking').replaceChildren();
    tip.hidden=true;
    for(const [code,path] of shapes)path.setAttribute('aria-label',names[code]);
  }
};