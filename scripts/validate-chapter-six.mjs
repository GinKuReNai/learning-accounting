import assert from 'node:assert/strict';
import { accounts, caseJournal, ledgerFor, purchaseEntry } from '../src/lib/chapter-six.ts';

for (const paid of [0, 1_000, 20_000, 59_000, 60_000]) {
  const lines = purchaseEntry(paid);
  assert.deepEqual(lines.filter(({ side }) => side === 'debit').map(({ amountYen }) => amountYen), [60_000]);
  assert.deepEqual(lines.filter(({ side }) => side === 'credit').map(({ amountYen }) => amountYen), [paid, 60_000 - paid].filter(Boolean));
}
for (const through of [1, 2, 3]) {
  const ledgers = accounts.map((account) => ledgerFor(account, through));
  assert.equal(ledgers.reduce((sum, { net }) => sum + net, 0), 0);
  assert.equal(ledgers.flatMap(({ rows }) => rows).length, caseJournal.slice(0, through).flatMap(({ lines }) => lines).length);
}
assert.equal(ledgerFor('備品', 2).rows[0].opposite, '諸口');
assert.equal(ledgerFor('普通預金', 2).rows[1].opposite, '備品');
assert.equal(ledgerFor('未払金', 2).net, -40_000);
assert.equal(ledgerFor('未払金', 3).net, 0);
assert.equal(ledgerFor('普通預金', 3).net, 240_000);
console.log('Chapter 6: payment boundaries, complete transfer, counterpart labels and balances passed.');
