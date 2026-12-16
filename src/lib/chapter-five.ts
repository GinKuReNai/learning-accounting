export const accountExamples = [
  { category: '資産', account: '普通預金', evidence: '銀行に預けていて支払いに使えるお金', increase: '借方' },
  { category: '負債', account: '借入金', evidence: '銀行から借りて、後で返すお金', increase: '貸方' },
  { category: '純資産', account: '資本金', evidence: '株主の出資のうち資本金として記録した額', increase: '貸方' },
  { category: '収益', account: '受取手数料', evidence: '完了した取次の仕事で得た手数料', increase: '貸方' },
  { category: '費用', account: '支払家賃', evidence: '当月に店舗を使用した対価', increase: '借方' },
] as const;

export function postingSide(example: (typeof accountExamples)[number], increases: boolean) {
  return increases ? example.increase : example.increase === '借方' ? '貸方' : '借方';
}

export function difference(debitTotal: number, creditTotal: number) {
  const net = debitTotal - creditTotal;
  return { amount: Math.abs(net), side: net > 0 ? '借方' : net < 0 ? '貸方' : 'なし' };
}

export function bankAccount(repayment: number) {
  const debit = [['出資の受入れ', 300_000], ['借入れ', 100_000], ['手数料の受取り', 16_000]] as const;
  const credit: [string, number][] = [['家賃の支払い', 4_000], ['借入元本の返済', repayment]];
  const debitTotal = debit.reduce((sum, [, amount]) => sum + amount, 0);
  const creditTotal = credit.reduce((sum, [, amount]) => sum + amount, 0);
  return { debit, credit, debitTotal, creditTotal, balance: difference(debitTotal, creditTotal) };
}
