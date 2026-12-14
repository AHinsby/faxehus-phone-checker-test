import test from 'node:test';
import assert from 'node:assert/strict';
import { createDailyCheck, importRoster, markPhone, missingStudents, normalizeSlotCode } from '../src/phone-checker.js';

const roster = importRoster([
  { className: 'Green', position: 1, slotCode: '114', name: 'Demo elev 1' },
  { className: 'Green', position: 2, slotCode: '205A', name: 'Demo elev 2' },
]);

test('preserves letter suffixes in phone-place codes', () => {
  assert.equal(normalizeSlotCode(' 205a '), '205A');
});

test('imports a class roster with position and slot code', () => {
  assert.deepEqual(roster[1], {
    id: 'Green:2', className: 'Green', position: 2, slotCode: '205A', name: 'Demo elev 2',
  });
  assert.throws(() => importRoster([
    { className: 'Green', position: 1, slotCode: '114', name: 'A' },
    { className: 'Green', position: 1, slotCode: '115', name: 'B' },
  ]), /Dublet/);
});

test('records daily statuses and lists only missing phones', () => {
  let check = createDailyCheck('2026-12-14', roster);
  check = markPhone(check, 'Green:1', 'yes');
  check = markPhone(check, 'Green:2', 'no');
  assert.deepEqual(missingStudents(check, roster).map(student => student.name), ['Demo elev 2']);
});

test('rejects unknown positions and invalid status', () => {
  const check = createDailyCheck('2026-12-14', roster);
  assert.throws(() => markPhone(check, 'Red:1', 'yes'), /Ukendt/);
  assert.throws(() => markPhone(check, 'Green:1', 'maybe'), /Ugyldig/);
});
