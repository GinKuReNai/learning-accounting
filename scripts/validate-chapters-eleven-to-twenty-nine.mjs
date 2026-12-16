import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inventoryComparison } from '../src/lib/inventory-comparison.ts';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const curriculum = JSON.parse(read('curriculum/grade-3/lessons.json'));
const assessments = JSON.parse(read('curriculum/grade-3/assessment-plan.json'));
const exercises = JSON.parse(read('src/data/exercises.json'));
const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
const assessmentById = new Map(assessments.exercises.map((exercise) => [exercise.id, exercise]));
for (const chapter of curriculum.chapters.slice(10, 29)) {
  const pages = curriculum.lessons.filter(({ chapterId }) => chapterId === chapter.id);
  const editionFor = (id) => pages.find((page) => page.id === id).applicableYears;
  const content = pages.map(({ id }) => read(`src/content/lessons/${id}.mdx`));
  assert(content.some((body) => body.includes('<ChapterCases ')), `${chapter.id}: 比較例がありません`);
  const questionIds = new Set();
  for (const [at, body] of content.entries()) {
    const page = pages[at];
    for (const [, id] of body.matchAll(/<Exercise\s+id="([^"]+)"/g)) {
      const exercise = byId.get(id);
      assert(exercise, `${chapter.id}: 演習がありません: ${id}`);
      const planned = assessmentById.get(id);
      assert(planned && planned.lessonId === exercise.lessonId, id);
      assert(pages.some(({ id }) => id === exercise.lessonId), id);
      assert(page.applicableYears.every((year) => editionFor(exercise.lessonId).includes(year)), id);
      assert(!questionIds.has(id), `${chapter.id}: 演習を重複表示しています: ${id}`);
      questionIds.add(id);
      const answer = exercise.answer;
      if (Array.isArray(answer)) {
        const sum = (side) => answer.filter((line) => line.side === side).reduce((total, line) => {
          assert(Number.isSafeInteger(line.amountYen) && line.amountYen > 0, id);
          return total + line.amountYen;
        }, 0);
        assert(sum('debit') > 0, id);
        assert.equal(sum('debit'), sum('credit'), id);
      }
    }
  }
  for (const lesson of pages) for (const id of lesson.exerciseIds) assert(questionIds.has(id), id);
  const checkpoint = [...questionIds].filter((id) => /-chapter-\d+$/.test(id));
  assert.equal(checkpoint.length, 5, `${chapter.id}: 章末問題数`);
  assert.equal(checkpoint.reduce((sum, id) => sum + byId.get(id).scoring.reduce((s, c) => s + c.points, 0), 0), 10, chapter.id);
}
console.log('Chapters 11–29: lesson coverage, comparisons, exercise links, annual routes, chapter scoring and balanced entries passed.');

assert.deepEqual(inventoryComparison(0), { unitsRemaining: 10, fifo: { issued: 0, ending: 1200 }, moving: { issued: 0, ending: 1200 } });
assert.deepEqual(inventoryComparison(6), { unitsRemaining: 4, fifo: { issued: 640, ending: 560 }, moving: { issued: 720, ending: 480 } });
assert.deepEqual(inventoryComparison(10), { unitsRemaining: 0, fifo: { issued: 1200, ending: 0 }, moving: { issued: 1200, ending: 0 } });
for (let sold = 0; sold <= 10; sold++) {
  const { fifo, moving } = inventoryComparison(sold);
  for (const { issued, ending } of [fifo, moving]) assert.equal(issued + ending, 1200);
}
console.log('Inventory comparison: FIFO and moving average checked across the full slider range.');

const ledger = new Map();
function post(debits, credits) {
  const total = (lines) => lines.reduce((sum, line) => sum + line[1], 0);
  assert.equal(total(debits), total(credits), '通期ケースの仕訳の貸借');
  for (const [account, amount] of debits) ledger.set(account, (ledger.get(account) ?? 0) + amount);
  for (const [account, amount] of credits) ledger.set(account, (ledger.get(account) ?? 0) - amount);
}
post([['普通預金', 400000]], [['資本金', 300000], ['借入金', 100000]]);
post([['仕入', 100 * 1000]], [['買掛金', 100 * 1000]]);
post([['売掛金', 60 * 2000]], [['売上', 60 * 2000]]);
post([['普通預金', 90000]], [['売掛金', 90000]]);
post([['買掛金', 70000]], [['普通預金', 70000]]);
post([['給料', 20000]], [['普通預金', 18000], ['預り金', 2000]]);
post([['備品', 60000]], [['普通預金', 60000]]);
post([['租税公課', 5000]], [['普通預金', 5000]]);
const endingStock = (100 - 60) * 1000;
post([['繰越商品', endingStock]], [['仕入', endingStock]]);
const depreciation = ledger.get('備品') / 5;
post([['減価償却費', depreciation]], [['備品減価償却累計額', depreciation]]);
const allowance = ledger.get('売掛金') / 100;
post([['貸倒引当金繰入', allowance]], [['貸倒引当金', allowance]]);
const balance = (...accounts) => accounts.reduce((sum, account) => sum + ledger.get(account), 0);
const profit = -balance('売上', '仕入', '給料', '租税公課', '減価償却費', '貸倒引当金繰入');
const assets = balance('普通預金', '売掛金', '貸倒引当金', '繰越商品', '備品', '備品減価償却累計額');
const liabilities = -balance('借入金', '買掛金', '預り金');
const equity = -balance('資本金') + profit;
assert.deepEqual({ bank: balance('普通預金'), profit, assets, liabilities, equity },
  { bank: 337000, profit: 22700, assets: 454700, liabilities: 132000, equity: 322700 });
assert.equal(assets, liabilities + equity);
const receivable = balance('売掛金');
post([['普通預金', receivable]], [['売掛金', receivable]]);
assert.deepEqual([balance('普通預金'), balance('売掛金')], [367000, 0]);
console.log('Annual case: ledger, adjusting entries, statement totals and next-year collection reconciled.');
