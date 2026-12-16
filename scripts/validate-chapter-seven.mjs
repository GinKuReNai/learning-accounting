import assert from 'node:assert/strict';
import {cashCount, pettySteps, transferCash} from '../src/lib/chapter-seven.ts';

const entries = [];
for (const [direction,cash,bank] of [['withdraw',21000,47000],['deposit',15000,53000]]) {
  const row = transferCash(direction);
  assert.deepEqual([row.cash,row.bank],[cash,bank]);
  assert.deepEqual(row.entry.map(({account})=>account),direction==='withdraw'?['現金','普通預金']:['普通預金','現金']);
  entries.push(row.entry);
}
for (const [stage,short,over] of [
  ['discovery',['現金過不足','現金'],['現金','現金過不足']],
  ['known',['通信費','現金過不足'],['現金過不足','受取手数料']],
  ['closing',['雑損','現金過不足'],['現金過不足','雑益']],
]) {
  for (const [actual,difference,accounts] of [[19400,-600,short],[20000,0,[]],[20600,600,over]]) {
    const row = cashCount(actual,stage);
    assert.equal(row.difference,difference);
    assert.deepEqual(row.entry.map(({account})=>account),accounts);
    assert(row.entry.every(({amount})=>amount===Math.abs(difference)));
    entries.push(row.entry);
  }
}
assert.deepEqual(pettySteps.map(({actual,book})=>[actual,book]),[[10000,10000],[8000,10000],[8000,8000],[10000,10000]]);
assert.deepEqual(pettySteps[2].entry.map(({amount})=>amount),[1200,800,2000]);
for (const entry of [...entries,...pettySteps.map(({entry})=>entry)]) {
  assert.equal(entry.reduce((sum,{side,amount})=>sum+(side==='debit'?amount:-amount),0),0);
}
console.log('Chapter 7: cash transfers, shortage/overage stages, petty cash and balanced entries passed.');
