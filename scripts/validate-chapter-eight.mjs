import assert from 'node:assert/strict';
import {checkCases, depositTransfer, loanAtMaturity, overdraftPayment} from '../src/lib/chapter-eight.ts';

const entries = checkCases.map(({entry})=>entry);
for (const amount of [0,25_000,60_000]) {
  const r=depositTransfer(amount);
  assert.deepEqual([r.a,r.b],[60_000-amount,10_000+amount]);
  entries.push(r.entry);
}
assert.deepEqual(checkCases.map(({entry})=>entry.map(({account})=>account)), [['現金','受取手数料'],['当座預金','現金'],['未払金','当座預金']]);
for (const months of [1,3,12]) {
  for (const lender of [true,false]) {
    const r=loanAtMaturity(months,lender);
    assert.equal(r.interest,600*months);
    assert.equal(r.total,120_000+600*months);
    assert(r.entry.some(({account,side})=>account===(lender?'受取利息':'支払利息')&&side===(lender?'credit':'debit')));
    entries.push(r.entry);
  }
}
for (const separate of [true,false]) {
  for (const [amount,borrowed] of [[10_000,0],[20_000,0],[35_000,15_000],[60_000,40_000],[61_000,41_000]]) {
    const r=overdraftPayment(amount,separate);
    assert.equal(r.processed,amount<=60_000);
    assert.equal(r.borrowed,borrowed);
    assert.equal(r.depositBalance,r.processed?(separate?Math.max(20_000-amount,0):20_000-amount):20_000);
    assert.equal(r.entry.some(({account})=>account==='当座借越'),separate&&r.processed&&borrowed>0);
    entries.push(r.entry);
  }
}
for (const entry of entries) assert.equal(entry.reduce((sum,{side,amount})=>sum+(side==='debit'?amount:-amount),0),0);
console.log('Chapter 8: bank transfers, paper checks, interest and overdraft boundaries passed.');
