window.fundingPanel = (() => {
  const el = (id) => document.getElementById('fb-' + id);
  const labels = {
    helpful: 'Helpful',
    more_grants: 'More grants requested',
    incorrect: 'Information flagged',
  };
  const colors = ['#75efc9', '#69cfff', '#ff907f'];
  const endpoint = '/api/funding-feedback';
  let data = [],
    subjects = { directory: 'Funding directory' },
    key = '',
    cursor = 0,
    revision = 0,
    selectedDay = '';
  const day = (t) => new Date(t + 19800000).toISOString().slice(0, 10);
  const sum = (rows) => rows.reduce((a, r) => a + r.n, 0);
  const totals = (rows) =>
    Object.keys(labels).map((v) => sum(rows.filter((r) => r.vote === v)));
  const breakdown = (rows) =>
    totals(rows)
      .map((n, i) => Object.values(labels)[i] + ' ' + n)
      .join(' · ');
  const node = (tag, text) => {
    const n = document.createElement(tag);
    n.textContent = text;
    return n;
  };
  async function load(period) {
    try {
      const res = await fetch(endpoint + '?period=' + period, {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }
  function render(response, events, period, legacyFailed = false) {
    if (el('period').value !== period) return;
    if (response) {
      subjects = response.subjects;
      const select = el('grant');
      const current = select.value;
      select.replaceChildren(new Option('All grants and directory', ''));
      for (const [id, name] of Object.entries(subjects))
        select.add(new Option(name, id));
      select.value = current;
    }
    const legacy = events
      .filter(
        (e) =>
          e.mode === 'funding' &&
          typeof e.eventType === 'string' &&
          e.eventType.startsWith('funding_') &&
          Object.hasOwn(labels, e.eventType.slice(8)),
      )
      .map((e) => ({
        subject: 'directory',
        vote: e.eventType.slice(8),
        day: day(e.ts),
        n: 1,
        region: 'unknown',
      }));
    data = [...(response?.rows || []), ...legacy];

    document.getElementById('funding-votes').textContent =
      'Funding feedback · ' +
      breakdown(data) +
      (!response || legacyFailed ? ' · Partial data' : '');
    el('status').textContent = [
      !response ? 'New responses unavailable.' : '',
      legacyFailed ? 'Earlier responses unavailable.' : '',
      legacy.length
        ? legacy.length +
          ' earlier directory responses included without location.'
        : '',
      'Updated ' + new Date().toLocaleTimeString(),
    ]
      .filter(Boolean)
      .join(' ');
    draw();
  }
  function stack(group) {
    const track = node('div', '');
    track.className = 'fb-stack';
    totals(group).forEach((n, i) => {
      const bar = node('i', '');
      bar.style.background = colors[i];
      bar.style.flexGrow = n;
      track.append(bar);
    });
    return track;
  }
  function ranking(target, rows, getKey, getLabel, onSelect) {
    const groups = new Map();
    for (const r of rows) {
      const k = getKey(r);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(r);
    }
    const container = el(target);
    container.replaceChildren();
    for (const [k, group] of [...groups].sort(
      (a, b) => sum(b[1]) - sum(a[1]),
    )) {
      const block = node(onSelect ? 'button' : 'div', '');
      block.className = onSelect ? 'fb-row fb-row-btn' : 'fb-row';
      if (onSelect) {
        block.type = 'button';
        block.setAttribute('aria-pressed', String(el('grant').value === k));
        block.onclick = () => onSelect(k);
      }
      block.append(
        node('b', sum(group)),
        node('span', getLabel(k)),
        stack(group),
        node('small', breakdown(group)),
      );
      container.append(block);
    }
    if (!groups.size)
      container.append(node('p', 'No responses for this selection.'));
  }
  function draw() {
    const rows = data.filter(
      (r) => !el('grant').value || el('grant').value === r.subject,
    );
    const count = sum(rows),
      values = totals(rows);
    el('cards').replaceChildren();
    [count, ...values].forEach((n, i) => {
      const card = node('div', '');
      card.className = 'panel';
      card.style.setProperty('--tone', i ? colors[i - 1] : '#eef7f4');
      card.append(
        node('span', i ? Object.values(labels)[i - 1] : 'Total responses'),
        node('b', n),
      );
      el('cards').append(card);
    });
    let angle = 0;
    el('ring').style.background = count
      ? 'conic-gradient(' +
        values
          .map((n, i) => {
            const start = angle;
            angle += (360 * n) / count;
            return colors[i] + ' ' + start + 'deg ' + angle + 'deg';
          })
          .join(',') +
        ')'
      : '#223b36';
    el('ring').replaceChildren(
      node('strong', count ? Math.round((100 * values[0]) / count) + '%' : '—'),
    );
    const legend = el('legend');
    legend.replaceChildren();
    Object.values(labels).forEach((label, i) => {
      const item = node('span', '');
      item.className = 'fb-legend-item';
      const swatch = node('i', '');
      swatch.style.background = colors[i];
      const pct = count ? Math.round((100 * values[i]) / count) : 0;
      item.append(swatch, node('span', label), node('b', `${values[i]} (${pct}%)`));
      legend.append(item);
    });
    const grouped = new Map();
    const period = el('period').value;
    const start =
      period === 'all'
        ? Math.min(
            ...rows.map((r) => Date.parse(r.day)),
            Date.parse(day(Date.now())),
          )
        : Date.parse(day(Date.now() - (period === '24h' ? 1 : 7) * 86400000));
    for (let t = start; t <= Date.parse(day(Date.now())); t += 86400000)
      grouped.set(day(t), []);
    for (const r of rows) grouped.get(r.day)?.push(r);
    const max = Math.max(1, ...[...grouped.values()].map(sum));
    const chart = el('trend'),
      atEnd = chart.scrollWidth - chart.clientWidth - chart.scrollLeft < 5,
      scroll = chart.scrollLeft;
    chart.replaceChildren();
    for (const [date, group] of grouped) {
      const button = node('button', '');
      button.type = 'button';
      const track = stack(group);
      track.style.height = Math.max(2, (112 * sum(group)) / max) + 'px';
      button.append(
        node('b', sum(group)),
        track,
        node(
          'span',
          new Date(date).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            timeZone: 'UTC',
          }),
        ),
      );
      button.title = date + ' · ' + breakdown(group);
      button.setAttribute('aria-label', button.title);
      button.onclick =
        button.onfocus =
        button.onpointerenter =
          () => {
            selectedDay = date;
            el('day').textContent = button.title;
          };
      chart.append(button);
    }
    chart.scrollLeft = atEnd ? chart.scrollWidth : scroll;
    el('day').textContent =
      selectedDay && grouped.has(selectedDay)
        ? selectedDay + ' · ' + breakdown(grouped.get(selectedDay))
        : count
          ? 'Select a day for the response breakdown.'
          : 'No responses for this selection.';
    ranking(
      'subjects',
      rows,
      (r) => r.subject,
      (id) => subjects[id] || id,
      (id) => {
        el('grant').value = el('grant').value === id ? '' : id;
        draw();
        resetComments();
      },
    );
    ranking(
      'states',
      rows,
      (r) =>
        ({ CT: 'CG', OR: 'OD', TS: 'TG', UK: 'UT', DN: 'DH', DD: 'DH' })[
          r.region
        ] || r.region,
      (code) =>
        names[code] ||
        (code === 'outside' ? 'Outside India' : 'Unknown / historical'),
    );
  }
  function lock() {
    revision++;
    key = '';
    cursor = 0;
    el('key').value = '';
    el('vote').value = '';
    el('comments').replaceChildren();
    el('message').textContent = '';
    el('access').hidden = false;
    el('comments-controls').hidden = true;
    el('lock').hidden = true;
    el('more').hidden = true;
  }
  async function comments(older = false) {
    const request = ++revision;
    el('more').hidden = true;
    if (!older) {
      cursor = 0;
      el('comments').replaceChildren();
    }
    el('message').textContent = 'Loading comments…';
    try {
      const params = new URLSearchParams({
        comments: '1',
        period: el('period').value,
        subject: el('grant').value,
        vote: el('vote').value,
        before: String(cursor),
      });
      const res = await fetch(endpoint + '?' + params, {
        cache: 'no-store',
        headers: { 'X-Feedback-Key': key },
      });
      if (!res.ok)
        throw Error(
          res.status === 403
            ? 'Invalid comments key.'
            : 'Comments unavailable.',
        );
      const page = await res.json();
      if (request !== revision) return;
      el('access').hidden = true;
      el('comments-controls').hidden = false;
      el('lock').hidden = false;
      for (const c of page.comments) {
        const entry = node('article', '');
        entry.append(
          node('strong', subjects[c.subject] || c.subject),
          node(
            'small',
            labels[c.vote] +
              ' · ' +
              new Date(c.created).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
              }) +
              ' IST',
          ),
          node('p', c.comment),
        );
        el('comments').append(entry);
        cursor = c.id;
      }
      el('message').textContent = cursor
        ? ''
        : 'No comments for this selection.';
      el('more').hidden = !page.more;
    } catch (error) {
      if (request === revision) {
        lock();
        el('message').textContent = error.message;
      }
    }
  }
  function resetComments() {
    if (key) comments();
  }
  el('grant').onchange = () => {
    draw();
    resetComments();
  };
  el('vote').onchange = resetComments;
  el('access').onsubmit = (e) => {
    e.preventDefault();
    key = el('key').value.trim();
    el('key').value = '';
    comments();
  };
  el('more').onclick = () => comments(true);
  el('lock').onclick = lock;
  window.addEventListener('pagehide', lock);
  return { load, render, lock, resetComments };
})();
