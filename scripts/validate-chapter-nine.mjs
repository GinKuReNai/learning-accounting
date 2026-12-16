import assert from 'node:assert/strict';
import { merchandiseEntry } from '../src/lib/chapter-nine.ts';

const fixtures = [
  ['three', false, 6, [['借方','仕入',7200],['貸方','現金',7200]]],
  ['three', true, 4, [['借方','現金',7200],['貸方','売上',7200]]],
  ['freight', false, 600, [['借方','仕入',7800],['貸方','現金',7800]]],
  ['freight', true, 600, [['借方','現金',7200],['貸方','売上',7200],['借方','発送費',600],['貸方','現金',600]]],
  ['returns', false, 2, [['借方','現金',2400],['貸方','仕入',2400]]],
  ['returns', true, 1, [['借方','売上',1800],['貸方','現金',1800]]],
];
for (const [mode,sells,amount,expected] of fixtures) assert.deepEqual(merchandiseEntry(mode,sells,amount).rows, expected);
for (const mode of ['three','returns','freight']) for (const sells of [false,true]) {
  for (const amount of mode === 'freight' ? [0,600,2000] : [1,sells ? 4 : 6]) {
    const {rows} = merchandiseEntry(mode,sells,amount);
    assert(rows.every(([, , value])=>value>0));
    assert.equal(rows.reduce((sum,[side, , value])=>sum+(side==='借方'?value:-value),0),0);
  }
}
assert.equal(merchandiseEntry('freight',true,0).rows.length,2);
console.log('Chapter 9: purchase/sale, shipping, returns and endpoint balances passed.');
