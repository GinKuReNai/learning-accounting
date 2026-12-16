export const initialInvestment = 300_000;

export function fundingPosition(borrowed: number, repay: boolean) {
  const paid = repay ? borrowed : 0;
  return { cash: initialInvestment + borrowed - paid, owed: borrowed - paid, paid };
}

export const invoices = [
  { id: 'A01', billed: 4000, collected: 1500 },
  { id: 'A02', billed: 4000, collected: 0 },
] as const;

export function invoicePosition(destination: (typeof invoices)[number]['id'] | 'pending') {
  const newPayment = 2500;
  const balances = invoices.map(({ id, billed, collected }) => {
    const totalCollected = collected + (destination === id ? newPayment : 0);
    return { id, collected: totalCollected, outstanding: billed - totalCollected };
  });
  return { balances, pending: destination === 'pending' ? newPayment : 0 };
}
