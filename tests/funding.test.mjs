import test from 'node:test';
import assert from 'node:assert/strict';
import { grants } from '../src/funding/catalogue.ts';
import { status, calendar, parseTracker } from '../src/funding/tools.ts';

const small = grants.find(g => g.id === 'icmr-anveshan-small');
test('Indian opening, countdown and cutoff boundaries', () => {
  const at = time => status(small, Date.parse(time + '+05:30')).label;
  assert.equal(at('2026-11-19T23:59'), 'Upcoming');
  assert.equal(at('2026-11-20T00:00'), 'Open');
  assert.equal(at('2027-01-13T00:00'), 'Closing soon');
  assert.equal(at('2027-01-20T16:59'), 'Closing today');
  assert.equal(at('2027-01-20T17:01'), 'Closed');
  assert.equal(status({...small, due:undefined}, Date.parse('2027-01-01')).label,'Verify status');
});
test('calendar timestamps reflect local deadlines', () => {
  assert.match(calendar(small), /DTSTART:20270120T113000Z/);
  assert.match(calendar(grants.find(g=>g.agency==='IADR')), /DTSTART:20270101T045900Z/);
});
test('tracker validates stages and IDs before importing', () => {
  const data = {[small.id]:{stage:'Preparing', notes:'draft'}};
  assert.deepEqual(parseTracker(JSON.stringify(data),grants),data);
  assert.throws(()=>parseTracker('{"invalid":{}}',grants));
  data[small.id].stage='invalid';
  assert.throws(()=>parseTracker(JSON.stringify(data),grants));
  assert.equal(new Set(grants.map(g=>g.id)).size,grants.length);
});

test('CATCH 2.0 extended deadline and existing tracker records', () => {
  const catch2 = grants.find(g => g.id === 'catch-2');
  const at = time => status(catch2, Date.parse(time + '+05:30')).label;
  assert.equal(at('2026-12-29T12:00'), 'Open');
  assert.equal(at('2027-01-15T23:58'), 'Closing today');
  assert.equal(at('2027-01-16T00:00'), 'Closed');
  const ics = calendar(catch2).replace(/\r\n /g, '');
  assert.match(ics, /DTSTART:20270115T182900Z/);
  assert.ok(ics.includes('URL:https://aikosh.indiaai.gov.in/home/competitions/details/d4e8d5dc-e19a-4ebc-a3d7-23082e5ca532'));
  const saved = {'catch-2':{stage:'Preparing', notes:'Existing notes'}};
  assert.deepEqual(parseTracker(JSON.stringify(saved), grants), saved);
});
