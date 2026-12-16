type Side = 'debit' | 'credit';
export type Line = { account: string; side: Side; amount: number };
const debit = (account: string, amount: number): Line => ({ account, side: 'debit', amount });
const credit = (account: string, amount: number): Line => ({ account, side: 'credit', amount });
const positive = (lines: Line[]) => lines.filter(({ amount }) => amount > 0);

export function depositTransfer(amount: number) {
  return { entry: positive([debit('普通預金（B銀行）', amount), credit('普通預金（A銀行）', amount)]), a: 60_000 - amount, b: 10_000 + amount };
}

export const checkCases = [
  { title: '他人振出小切手を受け取る', entry: [debit('現金', 12_000), credit('受取手数料', 12_000)] },
  { title: '受け取った小切手を当座預金に預ける', entry: [debit('当座預金', 12_000), credit('現金', 12_000)] },
  { title: '自己振出小切手を渡して未払金を支払う', entry: [debit('未払金', 8_000), credit('当座預金', 8_000)] },
];

export function loanAtMaturity(months: number, lender: boolean) {
  const principal = 120_000;
  const interest = principal * 6 * months / (100 * 12);
  const total = principal + interest;
  const entry = lender ? [debit('普通預金', total), credit('貸付金', principal), credit('受取利息', interest)]
    : [debit('借入金', principal), debit('支払利息', interest), credit('普通預金', total)];
  return { principal, interest, total, entry };
}

export function overdraftPayment(amount: number, separate: boolean) {
  const deposit = 20_000;
  const limit = 40_000;
  const borrowed = Math.max(amount - deposit, 0);
  if (borrowed > limit) return { processed: false, borrowed, depositBalance: deposit, entry: [] };
  return {
    processed: true, borrowed,
    depositBalance: separate ? Math.max(deposit - amount, 0) : deposit - amount,
    entry: positive(separate
      ? [debit('未払金', amount), credit('当座預金', Math.min(deposit, amount)), credit('当座借越', borrowed)]
      : [debit('未払金', amount), credit('当座預金', amount)]),
  };
}
