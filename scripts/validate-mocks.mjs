import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { gradeField, gradeJournal, mockDurationMs, readAmount } from '../src/lib/mock-grading.ts';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const lessons = new Map(read('curriculum/grade-3/lessons.json').lessons.map((lesson) => [lesson.id, lesson]));
const syllabus = new Map(read('curriculum/grade-3/syllabus.json').items.map((item) => [item.id, item]));
const plans = read('curriculum/grade-3/assessment-plan.json').mockExams;
const prompts = new Set();
assert.equal(mockDurationMs, 60 * 60 * 1000);
for (const [year, ids] of [[2026, [1, 2, 3]], [2027, [4, 5, 6]]]) {
  const exams = read(`src/data/mocks-${year}.json`);
  assert.deepEqual(exams.map(({ id }) => id), ids.map((id) => `g3-m-${id}`));
  for (const exam of exams) {
    const plan = plans.find(({ id }) => id === exam.id);
    assert.equal(exam.year, year, exam.id);
    assert.deepEqual(plan.publishedYears, [year], exam.id);
    assert(plan.variants[year].every(({ status }) => status === 'written'), exam.id);
    assert.equal(exam.title, plan.title, exam.id);
    assert.deepEqual(exam.questions.map(({ id, section }) => [id, section]), plan.variants[year].map(({ id, section }) => [id, section]));
    const scores = { q1: 0, q2a: 0, q2b: 0, q3: 0 };
    const available = (id) => lessons.get(id)?.applicableYears.includes(year) &&
      existsSync(new URL(`../src/content/lessons/${id}.mdx`, import.meta.url));
    for (const question of exam.questions) {
      const { id, section, prompt, explanation, commonError, journal, fields, lessonId } = question;
      for (const text of [prompt, explanation, commonError]) assert(typeof text === 'string' && text.trim(), id);
      assert(!prompts.has(prompt), `問題文の重複: ${id}`);
      prompts.add(prompt);
      assert(available(lessonId), id);
      const scopes = question.scopeIds ?? lessons.get(lessonId).scopeIds;
      assert(scopes.length > 0, `出題範囲が未分類: ${id}`);
      for (const scope of scopes) assert(syllabus.get(scope)?.applicableYears.includes(year), id);
      if (section === 'q1') {
        assert.equal(fields.length, 0, id);
        assert(journal.every(({ account, amountYen, side }) => account.trim() &&
          ['debit', 'credit'].includes(side) && Number.isSafeInteger(amountYen) && amountYen > 0), id);
        const sides = ['debit', 'credit'].map((side) => journal.filter((line) => line.side === side));
        assert(sides.every((lines) => lines.length >= 1 && lines.length <= 3), id);
        const total = (lines) => lines.reduce((sum, line) => sum + line.amountYen, 0);
        assert.equal(total(sides[0]), total(sides[1]), id);
        const entry = journal.map(({ account, side, amountYen }) => ({ account, side, amount: String(amountYen) }));
        assert.equal(gradeJournal(entry.toReversed(), journal), '正解', id);
        assert.notEqual(gradeJournal(entry.slice(1), journal), '正解', id);
        assert.equal(gradeJournal([{ ...entry[0], amount: String(journal[0].amountYen + 1) }, ...entry.slice(1)], journal), '金額', id);
        scores[section] += 3;
      } else {
        assert(!journal && fields.length >= 4, id);
        assert.equal(new Set(fields.map(({ label }) => label)).size, fields.length, id);
        for (const field of fields) {
          assert(field.label.trim() && Number.isSafeInteger(field.points) && field.points > 0, id);
          assert(typeof field.answer === 'number' ? Number.isSafeInteger(field.answer) : field.answer.trim(), id);
          assert.equal(gradeField('', field), '未記入', id);
          assert.equal(gradeField(String(field.answer), field), '正解', id);
          if (field.lessonId) assert(available(field.lessonId), id);
          scores[section] += field.points;
        }
      }
    }
    assert.deepEqual(scores, { q1: 45, q2a: 10, q2b: 10, q3: 35 }, exam.id);
  }
}
assert.equal(readAmount('１２，３００ 円'), 12300);
assert.equal(readAmount('−１２０円'), -120);
assert.equal(readAmount('0'), 0);
for (const bad of ['', '1,00', '1e3', '1.5', '円']) assert.equal(readAmount(bad), null);
const target = [{ account: '現金', side: 'debit', amountYen: 10 }, { account: '売掛金', side: 'credit', amountYen: 10 }];
const inverse = [{ account: '現金', side: 'credit', amount: '10' }, { account: '売掛金', side: 'debit', amount: '10' }];
assert.equal(gradeJournal(inverse, target), '借方・貸方');
console.log(`Six timed mocks: ${prompts.size} unique questions, plan IDs, annual scopes, balanced journals and 100-point grading passed.`);

const closing = new Map([2026, 2027].flatMap((year) => read(`src/data/mocks-${year}.json`))
  .map((exam) => [exam.id, Object.fromEntries(exam.questions.at(-1).fields.map(({ label, answer }) => [label, answer]))]));
const m1 = closing.get('g3-m-1');
const m2 = closing.get('g3-m-2');
const m3 = closing.get('g3-m-3');
const m4 = closing.get('g3-m-4');
const m5 = closing.get('g3-m-5');
const m6 = closing.get('g3-m-6');

// Recompute the decision-making totals in each closing problem from its source figures.
assert.equal(m1['売上原価'], m1['期首商品'] + m1['当期仕入'] - m1['期末商品']);
assert.equal(m1['当期純利益'], m1['売上高'] - m1['売上原価'] - m1['支払家賃の当期費用']);
assert.equal(m1['資産合計'], m1['現金'] + m1['普通預金'] + m1['前払家賃'] + m1['期末商品']);
assert.equal(m1['資産合計'], m1['資本金'] + m1['当期純利益']);
assert.equal(m2['損益計算書欄：仕入借方'], 50000 + m2['修正記入：仕入借方'] - m2['修正記入：仕入貸方']);
assert.equal(m2['損益計算書欄：当期純利益借方'], m2['損益計算書欄：売上貸方'] - m2['損益計算書欄：仕入借方'] - m2['損益計算書欄：支払家賃借方']);
assert.equal(m2['損益計算書欄：当期純利益借方'], m2['貸借対照表欄：当期純利益貸方']);
assert.equal(m3['備品減価償却累計額・貸方'], 12000 + m3['減価償却費・借方']);
assert.equal(m4['売上総利益'], 130000 - m4['売上原価']);
assert.equal(m4['当期純利益'], m4['売上総利益'] - m4['当期保険料']);
assert.equal(m4['資産合計'], 100000 + 50000 + m4['前払保険料'] + m4['期末商品']);
assert.equal(m4['負債・純資産合計'], 32000 + 100000 + m4['当期純利益']);
assert.equal(m4['資産合計'], m4['負債・純資産合計']);
assert.equal(m5['修正記入・減価償却費・借方'], 100000 / 5);
assert.equal(m5['修正記入・貸倒引当金繰入・借方'], m5['貸借対照表・売掛金・借方'] * 2 / 100);
assert.equal(m5['貸借対照表・当期純利益・貸方'], 100000 - m5['損益計算書・給料・借方'] -
  m5['修正記入・減価償却費・借方'] - m5['修正記入・貸倒引当金繰入・借方']);
assert.equal(m5['損益計算書・当期純利益・借方'], m5['貸借対照表・当期純利益・貸方']);
assert.equal(m6['仕入・借方残高'], 10000 + 60000 - m6['繰越商品・借方残高']);
assert.equal(m6['給料・借方残高'], 30000 + m6['未払給料・貸方残高']);
for (const exam of [m3, m6]) {
  for (const side of ['借方', '貸方']) {
    const balances = Object.entries(exam).filter(([label]) => label.endsWith(`・${side}`) || label.endsWith(`・${side}残高`));
    assert.equal(balances.reduce((sum, [, amount]) => sum + amount, 0), exam[`${side}合計`] ?? exam[`${side}残高合計`]);
  }
  assert.equal(exam['借方合計'] ?? exam['借方残高合計'], exam['貸方合計'] ?? exam['貸方残高合計']);
}
console.log('All six closing problems: profit, asset, worksheet or trial balance totals reconciled.');
