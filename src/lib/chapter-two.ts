const opening = {
  deposits: 400_000,
  inventory: 0,
  receivable: 0,
  loan: 100_000,
  unpaid: 0,
};

const movements = [
  { title: '出資と借入を受けた直後', changes: {} },
  { title: '商品20,000円を仕入れ、預金で払う', changes: { deposits: -20_000, inventory: 20_000 } },
  { title: '仕入額10,000円分を16,000円で販売し、代金は後日受け取る', changes: { inventory: -10_000, receivable: 16_000 } },
  { title: '代金16,000円が預金に入る', changes: { receivable: -16_000, deposits: 16_000 } },
  { title: '商品30,000円を受け取り、支払いは後日にする', changes: { inventory: 30_000, unpaid: 30_000 } },
  { title: '仕入先へ30,000円を預金で払う', changes: { deposits: -30_000, unpaid: -30_000 } },
  { title: '銀行へ借入の元のお金40,000円を返す', changes: { deposits: -40_000, loan: -40_000 } },
] satisfies { title: string; changes: Partial<typeof opening> }[];

const accounts = Object.keys(opening) as Array<keyof typeof opening>;
export const balanceSteps = movements.map((movement, index) => {
  const remaining = { ...opening };
  for (const { changes } of movements.slice(0, index + 1)) {
    const delta: Partial<typeof opening> = changes;
    for (const account of accounts) remaining[account] += delta[account] ?? 0;
  }
  const assets = remaining.deposits + remaining.inventory + remaining.receivable;
  const liabilities = remaining.loan + remaining.unpaid;
  return {
    title: movement.title,
    ...remaining,
    assets,
    liabilities,
    equity: assets - liabilities,
    capital: 300_000,
  };
});

export function availableBalanceSteps(mode: 'assets' | 'liabilities' | 'equity') {
  return mode === 'assets' ? balanceSteps.slice(0, 4) : balanceSteps;
}
