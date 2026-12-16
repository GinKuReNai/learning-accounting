import assert from 'node:assert/strict';
import { classifyTransaction, elements, transactions } from '../src/lib/chapter-four.ts';

const expected = [
  ['asset-increase', 'asset-decrease', 0, 0, 0],
  ['asset-increase', 'liability-increase', 1, 1, 0],
  ['liability-decrease', 'asset-decrease', -1, -1, 0],
  ['asset-increase', 'capital-increase', 1, 0, 1],
  ['capital-decrease', 'asset-decrease', -1, 0, -1],
  ['expense', 'asset-decrease', -1, 0, -1],
  ['asset-increase', 'revenue', 1, 0, 1],
  ['revenue', 'asset-decrease', -1, 0, -1],
  ['asset-increase', 'expense', 1, 0, 1],
];
assert.equal(elements.length, 8);
assert.equal(new Set(elements.map(({ id }) => id)).size, 8);
assert.equal(transactions.length, expected.length);
for (const [index, transaction] of transactions.entries()) {
  const [left, right, a, l, e] = expected[index];
  for (const amount of [1_000, transaction.amount, 50_000]) {
    const { parts, assets, liabilities, equity } = classifyTransaction(transaction, amount);
    assert.deepEqual(parts.map(({ lane, element }) => [lane, element]), [['left', left], ['right', right]], transaction.id);
    assert.deepEqual([assets, liabilities, equity], [a * amount, l * amount, e * amount], transaction.id);
    assert.equal(assets, liabilities + equity, transaction.id);
    assert.equal(parts.filter(({ reversed }) => reversed).length, transaction.id.endsWith('-refund') ? 1 : 0);
  }
}
console.log('Chapter 4: eight elements, nine transactions, cancellation direction and both amount limits passed.');
