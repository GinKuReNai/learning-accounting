import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const fromCurriculum = (file) => read(`curriculum/grade-3/${file}.json`);
const { parts, chapters, lessons } = fromCurriculum('lessons');
const { editions, items } = fromCurriculum('syllabus');
const concepts = fromCurriculum('concepts');
const coverage = fromCurriculum('coverage');
const { exercises, mockExams } = fromCurriculum('assessment-plan');
const { references } = read('sources/official-references.json');
const tasks = read('tasks/backlog.json');

function index(rows, key = 'id') {
  const result = new Map();
  for (const row of rows) {
    const id = row[key];
    assert(typeof id === 'string' && id.length, `Missing ${key}`);
    assert(!result.has(id), `Duplicate ID ${id}`);
    result.set(id, row);
  }
  return result;
}

function lookup(map, id) {
  assert(map.has(id), `Undefined reference: ${id}`);
  return map.get(id);
}

function topologicalSort(rows, dependencies) {
  const byId = index(rows);
  const remaining = new Map();
  const followers = new Map(rows.map(({ id }) => [id, []]));
  for (const { id } of rows) {
    const prerequisites = dependencies(lookup(byId, id));
    assert.equal(new Set(prerequisites).size, prerequisites.length, `Repeated prerequisite: ${id}`);
    remaining.set(id, prerequisites.length);
    for (const prerequisite of prerequisites) lookup(followers, prerequisite).push(id);
  }
  const order = rows.filter(({ id }) => remaining.get(id) === 0).map(({ id }) => id);
  for (const id of order) {
    for (const follower of followers.get(id)) {
      remaining.set(follower, remaining.get(follower) - 1);
      if (remaining.get(follower) === 0) order.push(follower);
    }
  }
  assert.equal(order.length, rows.length, `Cycle: ${[...remaining].filter(([, count]) => count).map(([id]) => id)}`);
  return order;
}

const years = editions.map(({ year }) => year);
const partById = index(parts);
const chapterById = index(chapters);
const lessonById = index(lessons);
const conceptById = index(concepts);
const scopeById = index(items);
const sourceById = index(references);
const exerciseById = index(exercises);
const mockById = index(mockExams);
index(mockExams.flatMap((mock) => Object.values(mock.variants).flat()));
const coverageById = index(coverage, 'scopeId');
const objectives = index(lessons.flatMap((lesson) => lesson.objectives.map((objective) => ({
  ...objective,
  lessonId: lesson.id,
}))));
assert.equal(coverage.length, items.length);

for (const row of [...lessons, ...concepts, ...items, ...exercises, ...mockExams]) {
  assert(row.applicableYears.length && row.applicableYears.every((year) => years.includes(year)), row.id);
  assert.equal(new Set(row.applicableYears).size, row.applicableYears.length, row.id);
}
for (const chapter of chapters) {
  lookup(partById, chapter.partId);
  assert(lessons.some((lesson) => lesson.chapterId === chapter.id), chapter.id);
}
for (const [position, lesson] of lessons.entries()) {
  assert.equal(lesson.order, position + 1, lesson.id);
  assert.equal(lookup(chapterById, lesson.chapterId).partId, lesson.partId, lesson.id);
  assert(lesson.title && Number.isInteger(lesson.minutes) && lesson.minutes > 0, lesson.id);
  assert(lesson.objectives.length && lesson.introducesConceptIds.length, lesson.id);
  for (const objective of lesson.objectives) {
    assert(objective.text && lesson.exerciseIds.some((id) => lookup(exerciseById, id).objectiveId === objective.id), objective.id);
  }
  for (const id of lesson.exerciseIds) assert.equal(lookup(exerciseById, id).lessonId, lesson.id, id);
  for (const id of lesson.introducesConceptIds) assert.equal(lookup(conceptById, id).introducedByLessonId, lesson.id, id);
  for (const id of lesson.scopeIds) assert(lookup(scopeById, id).lessonIds.includes(lesson.id), id);
  for (const id of lesson.sourceIds) lookup(sourceById, id);
}
for (const concept of concepts) {
  const lesson = lookup(lessonById, concept.introducedByLessonId);
  assert(lesson.introducesConceptIds.includes(concept.id) && concept.definition, concept.id);
  assert.deepEqual(concept.scopeIds, lesson.scopeIds, concept.id);
  assert.deepEqual(concept.applicableYears, lesson.applicableYears, concept.id);
  assert.deepEqual(concept.prerequisiteConceptIds, lesson.prerequisiteConceptIds, concept.id);
  for (const id of concept.relatedConceptIds) lookup(conceptById, id);
  for (const year of Object.keys(concept.annualPrerequisites)) assert(concept.applicableYears.includes(Number(year)), concept.id);
}
for (const exercise of exercises) {
  const owner = lookup(lessonById, exercise.lessonId);
  assert.equal(lookup(objectives, exercise.objectiveId).lessonId, owner.id, exercise.id);
  assert(owner.exerciseIds.includes(exercise.id), exercise.id);
  assert.deepEqual(exercise.applicableYears, owner.applicableYears, exercise.id);
  for (const id of exercise.scopeIds) assert(owner.scopeIds.includes(id), exercise.id);
}
for (const mock of mockExams) {
  assert.equal([...index(mock.sections, 'slot').values()].reduce((sum, section) => sum + section.points, 0), 100, mock.id);
  assert(mock.sections.every(({ points }) => Number.isInteger(points) && points > 0), mock.id);
  assert.equal(mock.totalPoints, 100, mock.id);
  assert.equal(mock.minutes, 60, mock.id);
  for (const year of mock.applicableYears) {
    const questions = mock.variants[year];
    assert.equal(questions.length, 18, mock.id);
    for (const section of mock.sections) {
      const sectionQuestions = questions.filter((question) => question.section === section.slot);
      assert.equal(sectionQuestions.length, section.slot === 'q1' ? 15 : 1, mock.id);
      assert.equal(sectionQuestions.reduce((sum, question) => sum + question.points, 0), section.points, mock.id);
      for (const question of sectionQuestions) {
        for (const id of question.scopeIds) {
          assert(lookup(scopeById, id).applicableYears.includes(year), question.id);
          assert(lookup(coverageById, id).years[year].mockTargets.some((target) => target.questionId === question.id), id);
        }
      }
    }
  }
}

for (const item of items) {
  const entry = lookup(coverageById, item.id);
  const validYears = item.applicableYears.map(String);
  assert.deepEqual(Object.keys(entry.years), validYears, item.id);
  assert.deepEqual(Object.keys(item.citations), validYears, item.id);
  for (const year of item.applicableYears) {
    const citation = item.citations[year];
    lookup(sourceById, citation.sourceId);
    assert.equal(citation.sourceId, `syllabus-${year}`, item.id);
    assert(Number.isInteger(citation.page) && citation.page >= 1 && citation.page <= 4 && citation.section, item.id);
    const plan = entry.years[year];
    assert.deepEqual(plan.lessonIds, item.lessonIds, item.id);
    assert(plan.lessonIds.length && plan.objectiveIds.length && plan.exerciseIds.length && plan.mockTargets.length, item.id);
    const mappedLessons = plan.lessonIds.map((id) => lookup(lessonById, id));
    assert(mappedLessons.every((lesson) => lesson.applicableYears.includes(year) && lesson.scopeIds.includes(item.id)), item.id);
    assert.deepEqual(plan.objectiveIds, mappedLessons.flatMap((lesson) => lesson.objectives.map(({ id }) => id)), item.id);
    for (const id of plan.exerciseIds) {
      const exercise = lookup(exerciseById, id);
      assert(plan.objectiveIds.includes(exercise.objectiveId) && exercise.applicableYears.includes(year) && exercise.scopeIds.includes(item.id), id);
    }
    assert(plan.objectiveIds.every((id) => plan.exerciseIds.some((exerciseId) => lookup(exerciseById, exerciseId).objectiveId === id)), item.id);
    for (const { mockId, section, questionId } of plan.mockTargets) {
      const mock = lookup(mockById, mockId);
      assert(mock.applicableYears.includes(year), mockId);
      const question = lookup(index(mock.variants[year]), questionId);
      assert(question.section === section && question.scopeIds.includes(item.id), questionId);
    }
  }
}

for (const year of years) {
  const active = (row) => row.applicableYears.includes(year);
  const annualConcepts = concepts.filter(active);
  const prerequisites = (concept) => [...concept.prerequisiteConceptIds, ...(concept.annualPrerequisites[year] ?? [])];
  const sorted = topologicalSort(annualConcepts, prerequisites);
  const reached = new Set();
  const pending = [conceptById.get('g3-c-mock')];
  while (pending.length) {
    const concept = pending.pop();
    if (reached.has(concept.id)) continue;
    reached.add(concept.id);
    pending.push(...prerequisites(concept).map((id) => lookup(conceptById, id)));
  }
  for (const concept of annualConcepts) {
    const lesson = lookup(lessonById, concept.introducedByLessonId);
    assert(reached.has(concept.id), `${year}: isolated lesson ${lesson.id}`);
    for (const id of prerequisites(concept)) {
      const prerequisite = lookup(conceptById, id);
      assert(lookup(lessonById, prerequisite.introducedByLessonId).order < lesson.order, `${year}: ${id} must precede ${lesson.id}`);
    }
  }
  console.log(`${year}: ${items.filter(active).length} scope items mapped, ${sorted.length} concepts topologically sorted, ${lessons.filter(active).length} reachable lessons`);
}

topologicalSort(tasks, (task) => task.dependsOn);
for (const task of tasks) {
  readFileSync(join(root, task.input));
  for (const id of task.targetLessonIds) lookup(lessonById, id);
}
const docs = ['README.md', 'AGENTS.md', 'curriculum/grade-3/coverage.md', ...readdirSync(join(root, 'specs')).map((name) => `specs/${name}`)];
for (const file of docs) {
  const path = join(root, file);
  const body = readFileSync(path, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const [, target] of body.matchAll(/\]\(([^)]+)\)/g)) {
    if (/^(https?:|#)/.test(target)) continue;
    readFileSync(resolve(path, '..', target.split('#')[0]));
  }
}
console.log(`Design checks passed: ${exercises.length} planned exercises, ${mockExams.length} mock designs, ${docs.length} documents`);
