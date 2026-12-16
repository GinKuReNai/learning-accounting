import assert from 'node:assert/strict';
import { accountExamples, postingSide, bankAccount, difference } from '../src/lib/chapter-five.ts';

assert.deepEqual(accountExamples.map((example) => postingSide(example, true)), ['借方', '貸方', '貸方', '貸方', '借方']);
assert.deepEqual(accountExamples.map((example) => postingSide(example, false)), ['貸方', '借方', '借方', '借方', '貸方']);
for (const [repayment, credit, balance] of [[0, 4_000, 412_000], [10_000, 14_000, 402_000], [100_000, 104_000, 312_000]]) {
  const account = bankAccount(repayment);
  assert.equal(account.debitTotal, 416_000);
  assert.equal(account.creditTotal, credit);
  assert.deepEqual(account.balance, { side: '借方', amount: balance });
}
assert.deepEqual(difference(10_000, 100_000), { side: '貸方', amount: 90_000 });
assert.deepEqual(difference(10_000, 10_000), { side: 'なし', amount: 0 });
console.log('Chapter 5: all account sides, repayment boundaries, credit and zero balances passed.');
