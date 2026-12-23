import { trackXamFixEvent } from '../utils/xamfixTelemetry';
import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Moon,
  Sun,
  ArrowUpRight,
  LayoutGrid,
  List,
  ArrowLeft,
} from 'lucide-react';
import { grants, type Grant } from './catalogue';
import {
  status,
  dateLabel,
  calendar,
  saveFile,
  parseTracker,
  stages,
  type Tracker,
} from './tools';
import './funding.css';

const key = 'xamfix_research_tracker';
const base = location.pathname === '/' ? '?core=research-funding' : '';
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
const bands: Record<string, [number, number]> = {
  'Up to ₹10 lakh': [0, 10],
  '₹10–50 lakh': [10, 50],
  '₹50 lakh–1 crore': [50, 100],
  '₹1–2 crore': [100, 200],
  'Above ₹2 crore': [201, Infinity],
};
function matches(g: Grant, band: string) {
  if (!band) return true;
  if (band === 'International') return !!g.usd;
  if (band === 'Call-specific') return !g.lakhs && !g.usd;
  return (
    !!g.lakhs &&
    !!bands[band] &&
    g.lakhs[1] >= bands[band][0] &&
    g.lakhs[0] <= bands[band][1]
  );
}

export default function Funding() {
  const visited = useRef(false);
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (visited.current) return;
    visited.current = true;
    void trackXamFixEvent('page_view', {
      mode: 'funding',
      coreId: 'research-funding',
    });
  }, []);
  const [iconFailed, setIconFailed] = useState(false);
  const [dark, toggle] = useState(() => read('xamfix_theme') !== 'light');
  const [params, set] = useState(() => new URLSearchParams(location.search));
  const [now, tick] = useState(Date.now);
  const [compact, layout] = useState(false);
  const [notice, tell] = useState('');
  const [warning, warn] = useState('');
  const [tracker, update] = useState<Tracker>(() => {
    try {
      return parseTracker(read(key) ?? '{}', grants);
    } catch {
      return {};
    }
  });
  useEffect(() => {
    document.title = 'Research Funding · XamFix';
    document.documentElement.dataset.xfTheme = read('xamfix_palette') ?? '';
    const timer = setInterval(() => tick(Date.now()), 1000);
    const back = () => {
      set(new URLSearchParams(location.search));
      tell('');
    };
    window.addEventListener('popstate', back);
    return () => {
      clearInterval(timer);
      window.removeEventListener('popstate', back);
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('xamfix_theme', dark ? 'dark' : 'light');
    } catch {
      /* session only */
    }
  }, [dark]);
  function commit(next: Tracker) {
    update(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      warn('');
    } catch {
      warn('Storage unavailable. Export your tracker before leaving.');
    }
  }
  function bookmark(g: Grant) {
    const next = { ...tracker };
    if (next[g.id]) {
      if (
        (next[g.id].notes || next[g.id].stage !== 'Saved') &&
        !confirm('Remove this grant and its tracking history?')
      )
        return;
      delete next[g.id];
    } else next[g.id] = { stage: 'Saved', notes: '' };
    commit(next);
  }
  const get = (k: string) => params.get(k) ?? '';
  function navigate(
    changes: Record<string, string>,
    push = false,
    reset = false,
  ) {
    const p = new URLSearchParams(reset ? base : params);
    for (const [k, v] of Object.entries(changes))
      if (v) p.set(k, v);
      else p.delete(k);
    if (push) {
      history.pushState(null, '', '?' + p);
      window.scrollTo(0, 0);
    } else history.replaceState(null, '', '?' + p);
    set(p);
    tell('');
  }
  const view = get('view');
  const detail = grants.find((g) => g.id === get('grant'));
  const rows = grants.map((g) => ({ g, ...status(g, now) }));
  const filtered = rows
    .filter(({ g, label, days }) => {
      const query = [
        g.name,
        g.agency,
        g.eligibility,
        g.amount,
        ...g.profile,
        ...g.topics,
        ...g.ideas,
      ]
        .join(' ')
        .toLowerCase();
      return (
        (!view ||
          (view === 'saved'
            ? tracker[g.id]
            : view === 'archive'
              ? label === 'Closed'
              : view === 'open'
                ? ['Open', 'Closing soon', 'Closing today'].includes(label)
                : view === 'soon'
                  ? label.startsWith('Closing')
                  : label === 'Upcoming')) &&
        (!get('agency') ||
          get('agency').toLowerCase() === g.agency.toLowerCase()) &&
        (!get('topic') || g.topics.includes(get('topic'))) &&
        (!get('profile') || g.profile.includes(get('profile'))) &&
        (!get('status') || label === get('status')) &&
        matches(g, get('amount')) &&
        (!get('days') ||
          (days >= 0 && days <= Number(get('days')) && label !== 'Closed')) &&
        get('q')
          .trim()
          .toLowerCase()
          .split(/\s+/)
          .every((word) => query.includes(word))
      );
    })
    .sort((a, b) => {
      if (get('sort') === 'Name') return a.g.name.localeCompare(b.g.name);
      const order = (a.g.due ?? '9999').localeCompare(b.g.due ?? '9999');
      if (get('sort') === 'Latest') return -order;
      return (
        Number(a.label === 'Closed') - Number(b.label === 'Closed') ||
        (a.label === 'Closed' ? -order : order)
      );
    });
  function select(k: string, title: string, values: string[]) {
    return (
      <select
        aria-label={title}
        value={
          values.find((v) => v.toLowerCase() === get(k).toLowerCase()) ?? ''
        }
        onChange={(e) => navigate({ [k]: e.target.value })}
      >
        <option value="">{title}</option>
        {[...new Set(values)].map((v) => (
          <option key={v} value={v}>
            {k === 'days' ? 'Within ' + v + ' days' : v}
          </option>
        ))}
      </select>
    );
  }
  function card(g: Grant, full = false) {
    const { label, days } = status(g, now);
    const item = tracker[g.id];
    const link = location.origin + '/research-funding/?grant=' + g.id;
    return (
      <article key={g.id} className={full ? 'detail' : ''}>
        <div className="flex items-center gap-3 flex-wrap">
          <strong>{g.agency}</strong>
          <span className="badge" data-state={label}>
            {label}
            {days > 0 && ['Open', 'Closing soon'].includes(label)
              ? ' · ' + days + ' days left'
              : ''}
          </span>
          <button
            className="ml-auto"
            aria-label={(item ? 'Unsave ' : 'Save ') + g.name}
            aria-pressed={!!item}
            onClick={() => bookmark(g)}
          >
            <Bookmark size={17} fill={item ? 'currentColor' : 'none'} />
            {item?.stage ?? 'Save'}
          </button>
        </div>
        <h2>{g.name}</h2>
        <div className="flex justify-between gap-3 flex-wrap">
          <b>{g.amount}</b>
          <span>
            {label === 'Upcoming'
              ? 'Opens ' + dateLabel(g.opens)
              : 'Due ' + dateLabel(g.due)}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(full ? g.topics : g.topics.slice(0, 3)).map((t) => (
            <span className="tag" key={t}>
              {t}
            </span>
          ))}
        </div>
        {!full ? (
          <button
            className="primary mt-auto self-start"
            onClick={() => navigate({ grant: g.id }, true)}
          >
            View details →
          </button>
        ) : (
          <>
            <hr />
            <h3>Eligibility and relevance</h3>
            <p>{g.eligibility}</p>
            {!!g.ideas.length && (
              <>
                <h3>Research ideas</h3>
                <ul className="list-disc pl-5">
                  {g.ideas.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </>
            )}
            <h3>Application window</h3>
            <p>
              {g.opens ? 'Opens ' + dateLabel(g.opens) + ' · ' : ''}Deadline{' '}
              {dateLabel(g.due)}{' '}
              {g.cutoff
                ? g.cutoff + ' ' + (g.zone ?? 'IST')
                : '· SVDC date only. Verify with the agency.'}
            </p>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(g.links).map(([title, url]) => (
                <a
                  className="primary"
                  key={title}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {title}
                  <ArrowUpRight size={16} />
                </a>
              ))}
              {typeof navigator.share === 'function' && (
                <button
                  onClick={async () => {
                    try {
                      await navigator.share({ title: g.name, url: link });
                    } catch (error) {
                      if ((error as Error).name !== 'AbortError') tell(link);
                    }
                  }}
                >
                  Share
                </button>
              )}
              {g.cutoff && g.due && label !== 'Closed' && (
                <button
                  onClick={() =>
                    saveFile(g.id + '.ics', calendar(g), 'text/calendar')
                  }
                >
                  Add to calendar
                </button>
              )}
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    tell('Link copied');
                  } catch {
                    tell(link);
                  }
                }}
              >
                Copy link
              </button>
            </div>
            <hr />
            <h3>My funding</h3>
            {item ? (
              <>
                <select
                  aria-label="Application stage"
                  value={item.stage}
                  onChange={(e) =>
                    commit({
                      ...tracker,
                      [g.id]: { ...item, stage: e.target.value },
                    })
                  }
                >
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <textarea
                  aria-label="Personal notes"
                  placeholder="Personal notes · saved in this browser"
                  rows={4}
                  value={item.notes}
                  onChange={(e) =>
                    commit({
                      ...tracker,
                      [g.id]: { ...item, notes: e.target.value },
                    })
                  }
                />
              </>
            ) : (
              <button onClick={() => bookmark(g)}>
                Save to track progress and add notes
              </button>
            )}
          </>
        )}
      </article>
    );
  }
  const counts = [
    ['', 'All grants', rows.length],
    [
      'open',
      'Open',
      rows.filter((r) => r.label === 'Open' || r.label.startsWith('Closing'))
        .length,
    ],
    [
      'soon',
      'Closing soon',
      rows.filter((r) => r.label.startsWith('Closing')).length,
    ],
    ['upcoming', 'Upcoming', rows.filter((r) => r.label === 'Upcoming').length],
    ['saved', 'Saved', Object.keys(tracker).length],
    ['archive', 'Closed', rows.filter((r) => r.label === 'Closed').length],
  ] as const;
  return (
    <div className="funding">
      <main>
        <header className="flex items-center gap-3 flex-wrap">
          <b className="text-xl">XamFix</b>
          <a href="#feedback" className="ml-auto">
            Feedback
          </a>
          <a href="/?choose=1">
            <ArrowLeft size={16} />
            Switch core
          </a>
          <button aria-label="Toggle theme" onClick={() => toggle(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <h1>
          {iconFailed ? (
            <span aria-hidden="true">💡</span>
          ) : (
            <img
              src="https://fonts.gstatic.com/s/e/notoemoji/latest/1f4a1/512.webp"
              alt=""
              className="size-9 sm:size-11 shrink-0 object-contain"
              onError={() => setIconFailed(true)}
            />
          )}
          Research Funding
        </h1>
        {warning && <p role="alert">{warning}</p>}
        {detail ? (
          <>
            <button onClick={() => navigate({ grant: '' }, true)}>
              ← Back to opportunities
            </button>
            {card(detail, true)}
          </>
        ) : (
          <>
            <p>Medical and dental research grants · SVDC 2026–27</p>
            {get('grant') && (
              <p>Grant unavailable. Browse the catalogue below.</p>
            )}
            <nav>
              {counts.map(([id, title, n]) => (
                <button
                  key={id}
                  aria-pressed={view === id}
                  onClick={() => navigate({ view: id }, true, true)}
                >
                  <b>{n}</b>
                  {title}
                </button>
              ))}
            </nav>
            {view === 'saved' && (
              <section className="flex gap-3 flex-wrap items-center mb-4">
                <span>Stored in this browser</span>
                <button
                  onClick={() =>
                    saveFile(
                      'my-funding.json',
                      JSON.stringify(tracker),
                      'application/json',
                    )
                  }
                >
                  Export tracker
                </button>
                <label>
                  Import tracker{' '}
                  <input
                    className="max-w-full"
                    type="file"
                    accept=".json"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      try {
                        const imported = parseTracker(await f.text(), grants);
                        if (
                          Object.keys(imported).some((k) => tracker[k]) &&
                          !confirm(
                            'Replace matching saved records with imported records?',
                          )
                        )
                          return;
                        commit({ ...tracker, ...imported });
                        tell('Tracker imported');
                      } catch {
                        tell('Invalid tracker file. No changes made.');
                      }
                    }}
                  />
                </label>
              </section>
            )}
            <div className="filters">
              <input
                type="search"
                placeholder="Search grants, eligibility or research areas"
                aria-label="Search grants"
                value={get('q')}
                onChange={(e) => navigate({ q: e.target.value })}
              />
              {select(
                'agency',
                'Agency',
                grants.map((g) => g.agency),
              )}
              {select(
                'topic',
                'Research area',
                grants.flatMap((g) => g.topics).sort(),
              )}
              {select(
                'profile',
                'Applicant',
                grants.flatMap((g) => g.profile).sort(),
              )}
              {select('amount', 'Funding amount', [
                ...Object.keys(bands),
                'International',
                'Call-specific',
              ])}
              {select('status', 'Status', [
                'Open',
                'Upcoming',
                'Closing soon',
                'Closing today',
                'Verify status',
                'Closed',
              ])}
              {select('days', 'Deadline', ['7', '30', '90'])}
            </div>
            <div className="flex gap-2 items-center flex-wrap my-5">
              <b aria-live="polite">{filtered.length} results</b>
              <button onClick={() => navigate({ view }, false, true)}>
                Clear filters
              </button>
              <div className="ml-auto">
                {select('sort', 'Nearest deadline', ['Latest', 'Name'])}
              </div>
              <button
                aria-label={compact ? 'Grid view' : 'List view'}
                onClick={() => layout(!compact)}
              >
                {compact ? <LayoutGrid /> : <List />}
              </button>
            </div>
            <section className={compact ? 'cards compact' : 'cards'}>
              {filtered.map((r) => card(r.g))}
            </section>
            {!filtered.length && (
              <p>
                No matching grants.{' '}
                <button onClick={() => navigate({}, true, true)}>
                  Show all grants
                </button>
              </p>
            )}
          </>
        )}
        <p role="status" className="break-all">
          {notice}
        </p>
        <section className="mt-6 rounded-2xl p-5 space-y-3 bg-[var(--xf-card)]" id="feedback">
          <h3>Was this directory useful?</h3>
          <p>
            Choose one response. Your notes and saved grants stay on this
            device.
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['funding_helpful', 'Yes, helpful'],
                ['funding_more_grants', 'Need more grants'],
                ['funding_incorrect', 'Information looks incorrect'],
              ] as const
            ).map(([event, label]) => (
              <button
                key={event}
                disabled={
                  feedback === 'Sending…' ||
                  feedback === 'Thanks for your feedback!'
                }
                onClick={async () => {
                  setFeedback('Sending…');
                  const ok = await trackXamFixEvent(event, {
                    mode: 'funding',
                    coreId: 'research-funding',
                  });
                  setFeedback(
                    ok
                      ? 'Thanks for your feedback!'
                      : 'Could not send feedback. Please retry on the live site.',
                  );
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p role="status">{feedback}</p>
        </section>
        <footer>
          We count visits by approximate region and collect the feedback option
          you select. Source · SVDC November 2026 circular. Agency links
          reviewed 23 Dec 2026. Check official calls for extensions and
          eligibility. ANRF dates are from the circular only. * SVDC provided no
          footnote. Amount filters include overlapping ranges.
        </footer>
      </main>
    </div>
  );
}
