// The library's own test sentences (from its Kotlin tests) must give the same answers here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseDateTime, parseAmount, parseAmounts } from '../js/parser.js';

const cases = JSON.parse(readFileSync(new URL('./library-cases.json', import.meta.url)));
const now = new Date(cases.now); // Thursday, 17 December 2026, 10:00

test(`${cases.dates.length} dates and times from the library`, () => {
  for (const c of cases.dates) {
    const got = parseDateTime(c.text, now, c.past);
    assert.deepEqual({ date: got.date, time: got.time, repeat: got.repeat, minutes: got.minutes },
      { date: c.date, time: c.time, repeat: c.repeat, minutes: c.minutes }, c.text);
    if (c.rest !== null) assert.equal(got.rest, c.rest, c.text);
  }
});

test(`${cases.amounts.length} amounts from the library`, () => {
  for (const c of cases.amounts) {
    const got = parseAmount(c.text);
    assert.equal(got?.value, c.value, c.text);
    assert.equal(got.hasCurrency, c.currency, c.text);
    if (c.rest !== null) assert.equal(got.rest, c.rest, c.text);
  }
  assert.deepEqual(parseAmounts('chai 120 aur petrol 3 hazar').map((a) => a.value), [120, 3000]);
});

test('text without a time or an amount is left alone', () => {
  for (const t of ['', 'yaad dila do', 'mujhe paani do', 'sat sri akal', 'no problem', 'kaam karna hai', 'meeting se 10 minute pehle']) {
    const got = parseDateTime(t, now);
    assert.deepEqual([got.date, got.time, got.repeat, got.minutes, got.rest], [null, null, 'none', 0, t]);
  }
  for (const t of ['', 'lakh lakh shukriya', 'k', '12:30', '2027-01-05', '0', 'sau dafa kaha', '0300 1234567', 'mujhe kitab do']) assert.equal(parseAmount(t), null, t);
});
