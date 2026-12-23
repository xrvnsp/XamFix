import { useState } from 'react';
import { grants } from './catalogue';

const options = [
  ['helpful', 'Yes, helpful'],
  ['more_grants', 'Need more grants'],
  ['incorrect', 'Information looks incorrect'],
];
const savedKey = (id: string) => 'xf_feedback_sent_' + id;
function sent(id: string) {
  try {
    return !!localStorage.getItem(savedKey(id));
  } catch {
    return false;
  }
}

export function Feedback({ initial }: { initial: string }) {
  const [subject, select] = useState(initial);
  const [vote, choose] = useState('');
  const [comment, write] = useState('');
  const [message, notify] = useState('');
  const [busy, lock] = useState(false);
  const [done, finish] = useState(() => sent(initial));
  async function submit() {
    if (busy || done || !vote) return;
    lock(true);
    notify('');
    try {
      let visitor = localStorage.getItem('xf_feedback_visitor');
      if (!visitor) {
        visitor = crypto.randomUUID();
        localStorage.setItem('xf_feedback_visitor', visitor);
      }
      const response = await fetch('/api/funding-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor, subject, vote, comment }),
      });
      if (response.status === 503) {
        notify(
          'Feedback service is temporarily unavailable. Please try again later.',
        );
        return;
      }
      if (response.status !== 201 && response.status !== 409) throw Error();
      finish(true);
      write('');
      notify(
        response.status === 201
          ? 'Thanks for your feedback!'
          : 'You already responded for this selection.',
      );
      try {
        localStorage.setItem(savedKey(subject), '1');
      } catch {
        /* Database also enforces uniqueness. */
      }
    } catch {
      notify(
        'Could not send feedback. Check your connection and allow browser storage, then try again.',
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section
      id="feedback"
      className="mt-6 rounded-2xl p-5 space-y-3 bg-[var(--xf-card)]"
    >
      <h3>Research Funding feedback</h3>
      <label className="block">
        What are you reviewing?
        <select
          className="block w-full mt-2"
          disabled={busy}
          value={subject}
          onChange={(e) => {
            const id = e.target.value;
            select(id);
            finish(sent(id));
            choose('');
            write('');
            notify('');
          }}
        >
          <option value="directory">Funding directory</option>
          {grants.map((g) => (
            <option key={g.id} value={g.id}>
              {g.agency} · {g.name}
            </option>
          ))}
        </select>
      </label>
      {!done && (
        <>
          <p>
            Was this {subject === 'directory' ? 'directory' : 'grant listing'}{' '}
            useful?
          </p>
          <div className="flex flex-wrap gap-2">
            {options.map(([id, label]) => (
              <button
                type="button"
                key={id}
                disabled={busy}
                aria-pressed={vote === id}
                className={vote === id ? 'primary' : ''}
                onClick={() => choose(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="flex items-center justify-between gap-2">
              <span>Comment or suggestion (optional)</span>
              <small className="opacity-75">{comment.length}/800</small>
            </span>
            <textarea
              className="w-full mt-2"
              rows={3}
              maxLength={800}
              disabled={busy}
              value={comment}
              onChange={(e) => write(e.target.value)}
              placeholder="What should we add or correct? Please omit personal or patient information."
            />
          </label>
          <p className="text-sm">
            One response per browser for each listing and the directory. We
            store your choice, approximate region, optional comment and a random
            browser identifier. Only authorized reviewers can read comments.
          </p>
          <button
            type="button"
            className="primary disabled:opacity-50"
            disabled={!vote || busy}
            onClick={submit}
          >
            {busy ? 'Sending…' : 'Send feedback'}
          </button>
        </>
      )}
      <p role="status">
        {message || (done ? 'You already responded for this selection.' : '')}
      </p>
    </section>
  );
}
