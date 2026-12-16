import assert from 'node:assert/strict';
import { caseEvents, financialResults, monthReport } from '../src/lib/chapter-three.ts';

assert.deepEqual(caseEvents.map(({ month }) => month), ['march', 'march', 'april']);
for (const [sale, profit] of [[8_000, -6_000], [14_000, 0], [16_000, 2_000], [24_000, 10_000]]) {
  assert.deepEqual(financialResults(sale), { sales: sale, expenses: 14_000, profit });
}
assert.deepEqual(monthReport('march'), {
  sales: 16_000, expenses: 14_000, profit: 2_000,
  deposits: 322_000, inventory: 30_000, receivable: 16_000, assets: 368_000, liabilities: 60_000,
  equity: 308_000, openingEquity: 306_000,
});
assert.deepEqual(monthReport('april'), {
  sales: 0, expenses: 0, profit: 0,
  deposits: 338_000, inventory: 30_000, receivable: 0, assets: 368_000, liabilities: 60_000,
  equity: 308_000, openingEquity: 308_000,
});
console.log('Chapter 3: period timeline, profit/loss boundaries and both month-end reports passed.');
