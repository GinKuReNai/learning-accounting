export const elements = [
  { id: 'asset-increase', label: '資産の増加', lane: 'left' },
  { id: 'liability-decrease', label: '負債の減少', lane: 'left' },
  { id: 'capital-decrease', label: '資本の減少', lane: 'left' },
  { id: 'expense', label: '費用の発生', lane: 'left' },
  { id: 'asset-decrease', label: '資産の減少', lane: 'right' },
  { id: 'liability-increase', label: '負債の増加', lane: 'right' },
  { id: 'capital-increase', label: '資本の増加', lane: 'right' },
  { id: 'revenue', label: '収益の発生', lane: 'right' },
] as const;

export const transactions = [
  { id: 'equipment', title: '机を買い、預金で支払う', amount: 20_000, changes: [['asset', 1, '机'], ['asset', -1, '普通預金']] },
  { id: 'loan', title: '銀行から借り、預金で受け取る', amount: 50_000, changes: [['asset', 1, '普通預金'], ['liability', 1, '返済の義務']] },
  { id: 'repayment', title: '借入の元のお金を預金で返す', amount: 10_000, changes: [['liability', -1, '返済の義務'], ['asset', -1, '普通預金']] },
  { id: 'investment', title: '出資を受け、全額を資本金にする', amount: 30_000, changes: [['asset', 1, '普通預金'], ['capital', 1, '資本金']] },
  { id: 'capital-return', title: '資本金を減らし、株主に預金から払い戻す', amount: 10_000, changes: [['capital', -1, '資本金'], ['asset', -1, '普通預金']] },
  { id: 'rent', title: '今月分の家賃を預金で支払う', amount: 4_000, changes: [['expense', 1, '家賃'], ['asset', -1, '普通預金']] },
  { id: 'service', title: '作業を終え、代金を預金で受け取る', amount: 16_000, changes: [['asset', 1, '普通預金'], ['revenue', 1, '作業の対価']] },
  { id: 'revenue-refund', title: '当月の収益を取り消し、同月中に全額返金する', amount: 16_000, changes: [['revenue', -1, '作業の対価'], ['asset', -1, '普通預金']] },
  { id: 'expense-refund', title: '取り消されたサービスの費用を戻し、同月中に全額の返金を受ける', amount: 4_000, changes: [['asset', 1, '普通預金'], ['expense', -1, 'サービスの利用料']] },
] as const;

type Transaction = (typeof transactions)[number];
type Lane = 'left' | 'right';

export function classifyTransaction(transaction: Transaction, amount: number = transaction.amount) {
  const parts = transaction.changes.map(([kind, direction, subject]) => {
    const isResult = kind === 'revenue' || kind === 'expense';
    const id = isResult ? kind : `${kind}-${direction === 1 ? 'increase' : 'decrease'}`;
    const element = elements.find((item) => item.id === id)!;
    const reversed = isResult && direction === -1;
    const lane: Lane = reversed ? (element.lane === 'left' ? 'right' : 'left') : element.lane;
    return {
      kind, direction, subject, lane, reversed, element: element.id,
      label: reversed ? (kind === 'expense' ? '費用の取消し' : '収益の取消し') : element.label,
    };
  });
  const delta = (kind: string) => parts.filter((part) => part.kind === kind)
    .reduce((sum, part) => sum + part.direction * amount, 0);
  const assets = delta('asset');
  const liabilities = delta('liability');
  const equity = delta('capital') + delta('revenue') - delta('expense');
  return { parts, amount, assets, liabilities, equity };
}
