import type { Grant } from './catalogue';
export function instant(g: Grant) {
  return Date.parse(
    g.due + 'T' + g.cutoff + ':00' + (g.zone === 'EST' ? '-05:00' : '+05:30'),
  );
}
export function status(g: Grant, now: number) {
  const local = new Date(now + (g.zone === 'EST' ? -300 : 330) * 60000)
    .toISOString()
    .slice(0, 10);
  const days = Math.round(
    (Date.parse(g.due ?? '') - Date.parse(local)) / 86400000,
  );
  if (g.opens && local < g.opens) return { label: 'Upcoming', days };
  if (days < 0 || now > instant(g)) return { label: 'Closed', days };
  if (!g.opens || !g.cutoff || !g.due) return { label: 'Verify status', days };
  return {
    label: days === 0 ? 'Closing today' : days <= 7 ? 'Closing soon' : 'Open',
    days,
  };
}
export function dateLabel(day?: string) {
  return day
    ? new Date(day).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'Unconfirmed';
}
export function saveFile(name: string, data: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function calendar(g: Grant) {
  const stamp = (time: number) =>
    new Date(time).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//XamFix//Research Funding//EN',
    'BEGIN:VEVENT',
    'UID:' + g.id + '-' + g.due + '@xamfix.pages.dev',
    'DTSTAMP:' + stamp(Date.now()),
    'DTSTART:' + stamp(instant(g)),
    'SUMMARY:Deadline - ' + g.agency + ' ' + g.name,
    'URL:' + Object.values(g.links)[0],
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Grant deadline tomorrow',
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map((line) => line.replace(/(.{72})(?=.)/g, '$1\r\n '))
    .join('\r\n');
}
export const stages = [
  'Saved',
  'Reviewing',
  'Preparing',
  'Submitted',
  'Awarded',
  'Unsuccessful',
];
export type Tracker = Record<string, { stage: string; notes: string }>;
export function parseTracker(data: string, grants: Grant[]) {
  const values = JSON.parse(data);
  if (!values || Array.isArray(values) || typeof values !== 'object')
    throw Error();
  const tracker: Tracker = {};
  for (const [id, item] of Object.entries(values)) {
    const entry = item as Tracker[string];
    if (
      !grants.some((g) => g.id === id) ||
      !stages.includes(entry.stage) ||
      typeof entry.notes !== 'string'
    )
      throw Error();
    tracker[id] = { stage: entry.stage, notes: entry.notes };
  }
  return tracker;
}
