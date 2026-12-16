export interface MockJournalLine {
  account: string;
  side: 'debit' | 'credit';
  amountYen: number;
}

export interface MockField {
  label: string;
  answer: string | number;
  points: number;
  lessonId?: string;
  aliases?: string[];
}

export interface MockQuestion {
  id: string;
  section: 'q1' | 'q2a' | 'q2b' | 'q3';
  prompt: string;
  lessonId: string;
  explanation: string;
  commonError: string;
  fields: MockField[];
  journal?: MockJournalLine[];
  scopeIds?: string[];
}

export interface MockExam {
  id: string;
  year: number;
  title: string;
  questions: MockQuestion[];
}

export const mockDurationMs = 60 * 60 * 1000;

export const normalizeText = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, '');
export function readAmount(value: string) {
  const normalized = normalizeText(value).replace(/−/g, '-').replace(/円$/, '');
  if (!/^[-+]?(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(normalized)) return null;
  const number = Number(normalized.replaceAll(',', ''));
  return Number.isSafeInteger(number) ? number : null;
}

export function gradeField(entered: string, field: MockField) {
  if (!entered.trim()) return '未記入';
  const correct = typeof field.answer === 'number'
    ? readAmount(entered) === field.answer
    : [field.answer, ...(field.aliases ?? [])].some((answer) => normalizeText(answer) === normalizeText(entered));
  return correct ? '正解' : typeof field.answer === 'number' ? '金額・数量' : '用語・分類';
}

export interface JournalInput {
  side: MockJournalLine['side'];
  account: string;
  amount: string;
}

export function gradeJournal(entered: JournalInput[], expected: MockJournalLine[]) {
  const lines = entered.filter(({ account, amount }) => account.trim() || amount.trim());
  if (!lines.length) return '未記入';
  if (lines.some(({ account, amount }) => !account.trim() || !amount.trim())) return '記入漏れ';
  const accounts = (side: MockJournalLine['side']) => lines.filter((line) => line.side === side).map(({ account }) => normalizeText(account)).sort();
  const expectedAccounts = (side: MockJournalLine['side']) => expected.filter((line) => line.side === side).map(({ account }) => normalizeText(account)).sort();
  if (JSON.stringify(accounts('debit')) !== JSON.stringify(expectedAccounts('debit')) ||
      JSON.stringify(accounts('credit')) !== JSON.stringify(expectedAccounts('credit'))) {
    const bothSides = [...accounts('debit'), ...accounts('credit')].sort();
    const wanted = [...expectedAccounts('debit'), ...expectedAccounts('credit')].sort();
    return JSON.stringify(bothSides) === JSON.stringify(wanted) ? '借方・貸方' : '勘定科目';
  }
  const key = (side: string, account: string, amount: number | null) => JSON.stringify([side, normalizeText(account), amount]);
  const actual = lines.map((line) => key(line.side, line.account, readAmount(line.amount))).sort();
  const solution = expected.map((line) => key(line.side, line.account, line.amountYen)).sort();
  return JSON.stringify(actual) === JSON.stringify(solution) ? '正解' : '金額';
}
