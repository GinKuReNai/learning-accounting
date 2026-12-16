import assert from 'node:assert/strict';
import { balanceSteps, availableBalanceSteps } from '../src/lib/chapter-two.ts';

const expected = [
  [400000, 0, 0, 100000, 0, 400000, 100000, 300000],
  [380000, 20000, 0, 100000, 0, 400000, 100000, 300000],
  [380000, 10000, 16000, 100000, 0, 406000, 100000, 306000],
  [396000, 10000, 0, 100000, 0, 406000, 100000, 306000],
  [396000, 40000, 0, 100000, 30000, 436000, 130000, 306000],
  [366000, 40000, 0, 100000, 0, 406000, 100000, 306000],
  [326000, 40000, 0, 60000, 0, 366000, 60000, 306000],
];

assert.deepEqual(balanceSteps.map((s) => [
  s.deposits, s.inventory, s.receivable, s.loan, s.unpaid, s.assets, s.liabilities, s.equity,
]), expected);
assert(balanceSteps.every(({ capital }) => capital === 300_000));
assert.equal(availableBalanceSteps('assets').length, 4);
assert.equal(availableBalanceSteps('liabilities').length, 7);
assert.equal(availableBalanceSteps('equity').length, 7);
console.log('Chapter 2: all seven transaction snapshots passed.');
