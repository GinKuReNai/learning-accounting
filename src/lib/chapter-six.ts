export const accounts = ['普通預金', '備品', '未払金', '資本金'] as const;
export type Account = (typeof accounts)[number];
type Side = 'debit' | 'credit';
type Line = { account: Account; side: Side; amountYen: number };
const line = (account: Account, side: Side, amountYen: number): Line => ({ account, side, amountYen });

export function purchaseEntry(paid: number) {
  return [line('備品', 'debit', 60_000), line('普通預金', 'credit', paid), line('未払金', 'credit', 60_000 - paid)]
    .filter(({ amountYen }) => amountYen > 0);
}

export const caseJournal = [
  { date: '4/1', lines: [line('普通預金', 'debit', 300_000), line('資本金', 'credit', 300_000)] },
  { date: '4/3', lines: purchaseEntry(20_000) },
  { date: '4/10', lines: [line('未払金', 'debit', 40_000), line('普通預金', 'credit', 40_000)] },
];

export function ledgerFor(account: Account, through: number) {
  const rows = caseJournal.slice(0, through).flatMap(({date, lines}) => lines.filter((line) => line.account === account).map((item) => {
    const names = new Set(lines.filter(({ side }) => side !== item.side).map(({ account }) => account));
    return { ...item, date, opposite: names.size === 1 ? [...names][0] : '諸口' };
  }));
  const total = (side: Side) => rows.filter((row) => row.side === side).reduce((sum, row) => sum + row.amountYen, 0);
  const debit = total('debit');
  const credit = total('credit');
  return { rows, debit, credit, net: debit - credit };
}
