import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_CORES, MEDICAL_EXAMS, getDefaultCoreForExam } from '../src/data/exams.ts';

test('CUET PG 2027 preset follows official NTA upload size limits', () => {
  const exam = MEDICAL_EXAMS.find((e) => e.id === 'cuet-pg');
  assert.ok(exam);
  assert.equal(exam.body, 'NTA');
  assert.match(exam.cycleNote, /21 Dec 2026 – 11 Jan 2027, 11:50 PM IST/);
  assert.deepEqual(exam.slots.map(({ id, minKB, maxKB, format }) => ({ id, minKB, maxKB, format })), [
    { id: 'photo', minKB: 10, maxKB: 200, format: 'image/jpeg' },
    { id: 'signature', minKB: 10, maxKB: 50, format: 'image/jpeg' },
  ]);
  for (const slot of exam.slots) {
    assert.ok(slot.recommendedKB >= slot.minKB && slot.recommendedKB <= slot.maxKB);
    assert.equal(slot.supportsNameDate, false);
    assert.match(slot.physicalDim, /Suggested/);
  }
  assert.match(exam.applicationHelp, /separate live photo/);
  assert.match(exam.applicationHelp, /50–300 KB/);
  assert.ok(exam.sourceLinks.every((source) => source.url.startsWith('https://nta.ac.in/') || source.url.startsWith('https://nta.gov.in/')));
});

test('CUET PG is reachable from both Medical and Nursing & Allied cores', () => {
  assert.equal(getDefaultCoreForExam('cuet-pg'), 'medical');
  for (const id of ['medical', 'nursing']) {
    assert.ok(EXAM_CORES.find((core) => core.id === id).examIds.includes('cuet-pg'));
  }
  assert.equal(new Set(MEDICAL_EXAMS.map((exam) => exam.id)).size, MEDICAL_EXAMS.length);
});
