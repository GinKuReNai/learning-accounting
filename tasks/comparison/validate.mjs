import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const spec = JSON.parse(readFileSync(new URL('../../curriculum/grade-3/lessons.json', import.meta.url)))
  .lessons.find(({ id }) => id === 'g3-l-returns');
const line = (account, side, amountYen) => ({ account, side, amountYen });
const expectedEntries = [
  [[line('売上', 'debit', 1800), line('現金', 'credit', 1800)]],
  [
    [line('現金', 'debit', 2100), line('仕入', 'credit', 2100)],
    [line('売上', 'debit', 1300), line('現金', 'credit', 1300)],
  ],
];
const normalized = (lines) => lines.map(({ account, side, amountYen }) =>
  `${account}/${side}/${amountYen}`).sort().join(',');

function validate(draft, check) {
  check('frontmatter', () => {
    assert.equal(draft.lessonId, spec.id);
    assert.equal(draft.title, spec.title);
    assert.deepEqual(draft.applicableYears, spec.applicableYears);
    assert.equal(draft.objective, spec.objectives[0].text);
  });
  check('markdown', () => {
    const length = [...draft.body].length;
    assert(length >= 500 && length <= 1200, `本文 ${length}字`);
    assert.match(draft.body, /^## .+/m);
    assert.match(draft.body, /^\s*\|(?:\s*:?-{3,}:?\s*\|){2,}/m);
    assert.doesNotMatch(draft.body, /^(?:import|export)\s|<\/?[A-Za-z]/m);
    assert.match(draft.body, /2,?400/);
  });
  check('exercise-contract', () => {
    assert.deepEqual(draft.exercises.map(({id}) => id), spec.exerciseIds);
    for (const [index, exercise] of draft.exercises.entries()) {
      for (const field of ['prompt', 'explanation', 'commonError']) {
        assert.equal(typeof exercise[field], 'string');
        assert(exercise[field].trim(), `${exercise.id}: ${field}`);
      }
      const points = exercise.scoring.map(({ criterion, points }) => {
        assert(typeof criterion === 'string' && criterion.trim());
        assert(Number.isSafeInteger(points) && points > 0);
        return points;
      }).sort().join(',');
      const allowed = index === 0 ? ['1,1'] : ['1,2,2', '1,1,1,1,1', '1,1,1,2'];
      assert(allowed.includes(points), `${exercise.id}: 配点構成 ${points}`);
      assert.equal(Object.hasOwn(exercise, 'cashChangeYen'), index === 1);
    }
  });
  check('journal-answers', () => {
    assert.equal(draft.exercises.length, expectedEntries.length);
    for (const [index, { entries }] of draft.exercises.entries()) {
      for (const entry of entries) {
        const signed = entry.map(({ side, amountYen }) => {
          assert(Number.isSafeInteger(amountYen) && amountYen > 0);
          assert(['debit', 'credit'].includes(side));
          return side === 'debit' ? amountYen : -amountYen;
        });
        assert.equal(signed.reduce((a, b) => a + b, 0), 0);
      }
      assert.deepEqual(entries.map(normalized).sort(), expectedEntries[index].map(normalized).sort());
    }
  });
  check('net-cash', () => {
    const applied = draft.exercises[1];
    const cash = applied.entries.flat().filter(({account}) => account === '現金')
      .reduce((sum, {side, amountYen}) => sum + (side === 'debit' ? amountYen : -amountYen), 0);
    assert.equal(applied.cashChangeYen, 3 * 700 - 1300);
    assert.equal(applied.cashChangeYen, cash);
  });
}

const paths = process.argv.slice(2);
assert(paths.length > 0, '候補JSONのパスを指定してください');
for (const path of paths) {
  const checks = {};
  try {
    validate(JSON.parse(readFileSync(path)), (label, run) => {
      try {
        run();
        checks[label] = { passed: true };
      } catch (error) {
        checks[label] = { passed: false, message: error.message };
      }
    });
  } catch (error) {
    checks.json = { passed: false, message: error.message };
  }
  if (Object.values(checks).some(({passed}) => !passed)) process.exitCode = 1;
  console.log(JSON.stringify({ path, checks }));
}
