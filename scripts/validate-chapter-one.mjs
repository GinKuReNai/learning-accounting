import assert from 'node:assert/strict';
import { fundingPosition, invoicePosition } from '../src/lib/chapter-one.ts';

for (const borrowed of [0, 100_000, 200_000]) {
  assert.deepEqual(fundingPosition(borrowed, false), { cash: 300_000 + borrowed, owed: borrowed, paid: 0 });
  assert.deepEqual(fundingPosition(borrowed, true), { cash: 300_000, owed: 0, paid: borrowed });
}
const cases = [
  ['pending', [2500, 4000], 2500],
  ['A01', [0, 4000], 0],
  ['A02', [2500, 1500], 0],
];
for (const [destination, outstanding, pending] of cases) {
  const state = invoicePosition(destination);
  assert.deepEqual(state.balances.map((row) => row.outstanding), outstanding);
  assert.equal(state.pending, pending);
  assert.equal(state.balances.reduce((sum, row) => sum + row.collected, state.pending), 4_000);
}
console.log('Chapter 1: funding boundaries and all three cash matching outcomes passed.');
