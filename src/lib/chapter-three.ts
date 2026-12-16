import { balanceSteps } from './chapter-two.ts';

export const openingMarch = balanceSteps[balanceSteps.length - 1];
export const caseEvents = [
  { date: '3月25日', month: 'march', label: '3月分の家賃4,000円を預金で支払う' },
  { date: '3月29日', month: 'march', label: '仕入額10,000円の商品を16,000円で販売し、後日回収する' },
  { date: '4月5日', month: 'april', label: '3月の販売代金16,000円を預金で回収する' },
] as const;

export const costOfGoods = 10_000;
export const marchRent = 4_000;
export const originalSale = 16_000;

export function financialResults(sales: number) {
  const expenses = costOfGoods + marchRent;
  return { sales, expenses, profit: sales - expenses };
}

export function monthReport(month: 'march' | 'april') {
  const march = financialResults(originalSale);
  const received = month === 'april' ? originalSale : 0;
  const deposits = openingMarch.deposits - marchRent + received;
  const inventory = openingMarch.inventory - costOfGoods;
  const receivable = originalSale - received;
  const assets = deposits + inventory + receivable;
  const liabilities = openingMarch.liabilities;
  const activity = month === 'march' ? march : { sales: 0, expenses: 0, profit: 0 };
  return {
    ...activity,
    deposits, inventory, receivable, assets, liabilities,
    equity: openingMarch.equity + march.profit,
    openingEquity: month === 'march' ? openingMarch.equity : openingMarch.equity + march.profit,
  };
}
