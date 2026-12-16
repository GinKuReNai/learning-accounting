type EntryLine = { account: string; side: 'debit' | 'credit'; amount: number };

const debit = (account: string, amount: number): EntryLine => ({account, side:'debit', amount});
const credit = (account: string, amount: number): EntryLine => ({account, side:'credit', amount});

export function transferCash(direction: 'withdraw' | 'deposit') {
  const change = direction === 'withdraw' ? 3_000 : -3_000;
  const receiving = change > 0 ? '現金' : '普通預金';
  const paying = change > 0 ? '普通預金' : '現金';
  return { cash: 18_000 + change, bank: 50_000 - change, entry: [debit(receiving, 3_000), credit(paying, 3_000)] };
}

export function cashCount(actual: number, stage: 'discovery' | 'known' | 'closing') {
  const difference = actual - 20_000;
  const amount = Math.abs(difference);
  const offset = '現金過不足';
  let entry: EntryLine[] = [];
  if (difference) {
    if (stage === 'discovery') entry = difference < 0 ? [debit(offset, amount), credit('現金', amount)] : [debit('現金', amount), credit(offset, amount)];
    else if (difference < 0) entry = [debit(stage === 'known' ? '通信費' : '雑損', amount), credit(offset, amount)];
    else entry = [debit(offset, amount), credit(stage === 'known' ? '受取手数料' : '雑益', amount)];
  }
  return { difference, cash: actual, entry };
}

export const pettySteps = [
  { title: '交付', actual: 10_000, book: 10_000, entry: [debit('小口現金', 10_000), credit('普通預金', 10_000)] },
  { title: '担当者が支払う', actual: 8_000, book: 10_000, entry: [] },
  { title: '支払報告', actual: 8_000, book: 8_000, entry: [debit('通信費', 1_200), debit('旅費交通費', 800), credit('小口現金', 2_000)] },
  { title: '補給', actual: 10_000, book: 10_000, entry: [debit('小口現金', 2_000), credit('普通預金', 2_000)] },
];
