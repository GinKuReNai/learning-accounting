import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { load } from 'cheerio';

const dist = new URL('../dist/', import.meta.url);
const origin = process.env.SITE_ORIGIN ?? 'https://accounting.example';
const base = (process.env.SITE_BASE ?? '').replace(/\/$/, '');
const files = readdirSync(dist, { recursive: true }).map((path) => path.split(sep).join('/'));
const documents = new Map();
for (const path of files.filter((path) => path.endsWith('.html'))) {
  const route = base + '/' + path.replace(/index\.html$/, '');
  documents.set(route, load(readFileSync(new URL(path, dist), 'utf8')));
}

const problems = [];
for (const [route, page] of documents) {
  for (const { attribs } of page('a[href]').toArray()) {
    const target = new URL(attribs.href, origin + route);
    if (target.origin !== origin) continue;
    const path = decodeURIComponent(target.pathname);
    const destination = documents.get(path) ?? documents.get(path + '/');
    if (!destination) {
      if (!path.startsWith(base + '/') || !files.includes(path.slice(base.length + 1))) problems.push(`${route} → ${attribs.href}`);
      continue;
    }
    if (target.hash) {
      const anchor = decodeURIComponent(target.hash.slice(1));
      const matches = destination('[id], a[name]').toArray()
        .some(({ attribs }) => attribs.id === anchor || attribs.name === anchor);
      if (!matches) problems.push(`${route} → ${attribs.href}`);
    }
  }
}
assert.equal(problems.length, 0, `Broken internal links:\n${problems.join('\n')}`);

const syllabus = JSON.parse(readFileSync(new URL('../curriculum/grade-3/syllabus.json', import.meta.url)));
const commonCount = syllabus.items.filter((item) =>
  syllabus.editions.every(({ year }) => item.applicableYears.includes(year))).length;
const counts = [['common', commonCount], ...syllabus.editions.map(({ year }) => [
  String(year),
  syllabus.items.filter((item) => item.applicableYears.includes(year)).length,
])];
for (const [edition, count] of counts) {
  const prefix = `${base}/grade-3/${edition}/`;
  const coverage = documents.get(prefix + 'coverage/');
  assert(coverage, `No coverage for ${edition}`);
  assert.equal(coverage('tbody tr').length, count, `Coverage row count for ${edition}`);
  for (const [route, page] of documents) {
    if (!route.startsWith(prefix)) continue;
    assert.equal(page('nav[aria-label="受験年度"] a[aria-current]').length, 1, route);
    assert(page('a[href="' + prefix + 'search/"]').length, `Missing scoped search: ${route}`);
    for (const { attribs } of page('.pagination-links a, [aria-labelledby="prerequisites"] a').toArray()) {
      assert(attribs.href.startsWith(prefix), `Link outside ${edition}: ${attribs.href}`);
    }
  }
}
assert(files.includes(join('pagefind', 'pagefind.js').split(sep).join('/')), 'Search index missing');
console.log(`Verified internal links, anchors and annual navigation on ${documents.size} pages.`);

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url)));
const { lessons } = read('curriculum/grade-3/lessons.json');
const lessonById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
const coverageByScope = new Map(read('curriculum/grade-3/coverage.json').map((item) => [item.scopeId, item]));
const { exercises } = read('curriculum/grade-3/assessment-plan.json');
const publishedExercises = new Set(read('src/data/exercises.json').map(({ id }) => id));

for (const { year } of syllabus.editions) {
  const prefix = `${base}/grade-3/${year}/`;
  const yearLessons = lessons.filter(({ applicableYears }) => applicableYears.includes(year));
  const yearExercises = exercises.filter(({ applicableYears }) => applicableYears.includes(year));
  const exams = read(`src/data/mocks-${year}.json`);
  const scopes = syllabus.items.filter(({ applicableYears }) => applicableYears.includes(year));
  const renderedExercises = new Map();
  for (const lesson of lessons) {
    const page = documents.get(`${prefix}${lesson.id}/`);
    assert.equal(Boolean(page), lesson.applicableYears.includes(year), `${year}: ${lesson.id}`);
    if (!page) continue;
    for (const panel of page('[aria-label="演習問題"][id]').toArray()) {
      const id = panel.attribs.id;
      assert(!renderedExercises.has(id), `${year}: 重複する演習 ${id}`);
      renderedExercises.set(id, lesson);
    }
  }
  assert.deepEqual([...renderedExercises.keys()].sort(), yearExercises.map(({ id }) => id).sort(), `${year}: 表示された演習`);
  for (const exercise of yearExercises) {
    assert(publishedExercises.has(exercise.id), exercise.id);
    assert.equal(renderedExercises.get(exercise.id).chapterId, lessonById.get(exercise.lessonId).chapterId, exercise.id);
  }
  for (const { id, year: mockYear } of exams) {
    assert.equal(mockYear, year, id);
    assert(documents.has(`${prefix}${id}/`), id);
    assert(!documents.has(`${base}/grade-3/common/${id}/`), id);
    for (const other of syllabus.editions.filter((edition) => edition.year !== year)) {
      assert(!documents.has(`${base}/grade-3/${other.year}/${id}/`), id);
    }
  }
  let testedScopes = 0;
  const tables = [documents.get(prefix + 'coverage/'), documents.get(base + '/grade-3/common/coverage/')];
  for (const scope of scopes) {
    const plan = coverageByScope.get(scope.id).years[year];
    const declared = exams.flatMap((exam) => exam.questions
      .filter((question) => (question.scopeIds ?? lessonById.get(question.lessonId).scopeIds).includes(scope.id))
      .map((question) => `${prefix}${exam.id}/#${question.id}`));
    const candidateCount = plan.exerciseIds.filter((id) => renderedExercises.has(id)).length;
    assert(candidateCount > 0, `${year}: 演習がない出題項目 ${scope.id}`);
    assert(plan.lessonIds.every((id) => documents.has(`${prefix}${id}/`)), scope.id);
    if (scope.applicableYears.length === 1) assert(declared.length > 0, `年度差分の模試がない: ${scope.id}`);
    if (declared.length) testedScopes++;
    for (const [index, table] of tables.entries()) {
      if (index === 1 && scope.applicableYears.length !== syllabus.editions.length) continue;
      const row = table(`#${scope.id} [data-coverage-year="${year}"]`);
      assert.equal(Number(row.find('[data-exercise-count]').attr('data-exercise-count')), candidateCount, scope.id);
      assert.equal(Number(row.find('[data-mock-count]').attr('data-mock-count')), declared.length, scope.id);
      assert.deepEqual(row.find('[data-mock-question]').toArray().map((link) => link.attribs.href), declared, scope.id);
    }
  }
  console.log(`${year}: ${scopes.length} syllabus items, ${yearLessons.length} rendered lessons, ${renderedExercises.size} rendered exercises, ${testedScopes} syllabus items covered by ${exams.length} mocks.`);
}
