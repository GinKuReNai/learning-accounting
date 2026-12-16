import assert from 'node:assert/strict';
import { settlementSteps } from '../src/lib/chapter-ten.ts';
const sum = (lines) => lines.reduce((total,[,amount])=>total+amount,0);
for (const mode of ['trade','card','electronic','notes','note-loan']) {
  for (const alternative of [false,true]) {
    const steps = settlementSteps(mode,alternative);
    const net = new Map();
    for (const {debit,credit} of steps) {
      assert.equal(sum(debit),sum(credit));
      for (const [account,amount] of debit) net.set(account,(net.get(account)??0)+amount);
      for (const [account,amount] of credit) net.set(account,(net.get(account)??0)-amount);
    }
    const expected = {
      trade: alternative ? {仕入:24000,買掛金:0,普通預金:-24000} : {売上:-24000,売掛金:0,普通預金:24000},
      card: {クレジット売掛金:0,売上:-30000,支払手数料:900,普通預金:29100},
      electronic: alternative ? {買掛金:24000,電子記録債務:0,普通預金:-24000} : {売掛金:-24000,電子記録債権:0,普通預金:24000},
      notes: alternative ? {買掛金:24000,支払手形:0,当座預金:-24000} : {売掛金:-24000,受取手形:0,普通預金:24000},
      'note-loan': alternative ? {手形借入金:0,普通預金:50000,当座預金:-50000} : {手形貸付金:0,普通預金:0},
    };
    assert.deepEqual(Object.fromEntries(net), expected[mode]);
  }
}
console.log('Chapter 10: all settlement sequences balance and clear the amounts owed.');
