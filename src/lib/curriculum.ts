import { getCollection } from 'astro:content';
import syllabus from '../../curriculum/grade-3/syllabus.json';
import curriculum from '../../curriculum/grade-3/lessons.json';
import conceptPlan from '../../curriculum/grade-3/concepts.json';
import coverage from '../../curriculum/grade-3/coverage.json';
import officialSources from '../../sources/official-references.json';
import exerciseData from '../data/exercises.json';
import assessment from '../../curriculum/grade-3/assessment-plan.json';
import { exerciseSchema, lessonSchema } from './schemas';
import { mocks } from './mocks';
import type { MockQuestion } from './mock-grading';

export const lessons = curriculum.lessons.map((lesson) => lessonSchema.parse(lesson));
export const { parts, chapters } = curriculum;
export const editions = [
  { id: 'common', label: '共通ルート', period: '受験日が未定の方' },
  ...syllabus.editions.map((edition) => ({
    id: String(edition.year),
    label: `${edition.year}年度`,
    period: `${edition.effectiveFrom}〜${edition.effectiveThrough}`,
  })),
];

export function editionPath(edition: string, page = '') {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/grade-3/${edition}/${page ? `${page}/` : ''}`;
}

export function appliesTo(years: number[], edition: string) {
  return edition === 'common'
    ? syllabus.editions.every(({ year }) => years.includes(year))
    : years.includes(Number(edition));
}

export function getLesson(id: string) {
  const lesson = lessons.find((item) => item.id === id);
  if (!lesson) throw new Error(`教材IDが見つかりません: ${id}`);
  return lesson;
}

export function getPrerequisites(id: string, edition: string) {
  const lesson = getLesson(id);
  const introduced = conceptPlan.filter((concept) => lesson.introducesConceptIds.includes(concept.id));
  const ids = new Set([
    ...lesson.prerequisiteConceptIds,
    ...introduced.flatMap((concept) => {
      const annual: Partial<Record<string, string[]>> = concept.annualPrerequisites;
      return annual[edition] ?? [];
    }),
  ]);
  return [...ids].map((id) => {
    const concept = conceptPlan.find((item) => item.id === id);
    if (!concept) throw new Error(`概念IDが見つかりません: ${id}`);
    return concept;
  });
}

const exercises = new Map(exerciseData.map((data) => {
  const exercise = exerciseSchema.parse(data);
  const plan = assessment.exercises.find((item) => item.id === exercise.id);
  if (!plan || plan.lessonId !== exercise.lessonId || !getLesson(exercise.lessonId).exerciseIds.includes(exercise.id)) {
    throw new Error(`教材に登録されていない演習: ${exercise.id}`);
  }
  return [exercise.id, { ...plan, ...exercise, format: typeof exercise.answer === 'string' ? '記述' : '仕訳' }];
}));
if (exercises.size !== exerciseData.length) throw new Error('演習IDが重複しています');

export function getExercise(id: string) {
  const exercise = exercises.get(id);
  if (!exercise) throw new Error(`演習IDが見つかりません: ${id}`);
  return exercise;
}

export async function getLessonBodies() {
  const entries = await getCollection('lessons');
  const seen = new Set<string>();
  for (const { id, data } of entries) {
    const lesson = getLesson(data.lessonId);
    if (id !== data.lessonId || seen.has(data.lessonId) || lesson.title !== data.title) {
      throw new Error(`教材本文のファイル名・ID・タイトルを確認してください: ${id}`);
    }
    seen.add(data.lessonId);
  }
  return entries;
}

export function getMockScopeIds(question: MockQuestion) {
  return question.scopeIds ?? getLesson(question.lessonId).scopeIds;
}

export interface MockQuestionLink {
  examId: string;
  title: string;
  questionId: string;
  label: string;
}

export function getCoverage(edition: string) {
  return syllabus.items.filter((item) => appliesTo(item.applicableYears, edition)).map((item) => {
    const plan = coverage.find((plan) => plan.scopeId === item.id);
    if (!plan) throw new Error(`対応表に項目がありません: ${item.id}`);
    const citations = Object.entries(item.citations)
      .filter(([year]) => edition === 'common' || year === edition)
      .map(([year, citation]) => {
        const source = officialSources.references.find((reference) => reference.id === citation.sourceId);
        if (!source) throw new Error(`出典が見つかりません: ${citation.sourceId}`);
        const mapping = plan.years[year as keyof typeof plan.years];
        const exerciseCount = (mapping?.exerciseIds ?? []).filter((id) => exercises.has(id)).length;
        const mockQuestions: MockQuestionLink[] = mocks.filter((exam) => String(exam.year) === year).flatMap((exam) =>
          exam.questions.filter((question) => getMockScopeIds(question).includes(item.id))
            .map((question) => ({
              examId: exam.id,
              title: exam.title,
              questionId: question.id,
              label: question.section === 'q1' ? `仕訳 ${Number(question.id.slice(-2))}`
                : { q2a: '第2問（1）', q2b: '第2問（2）', q3: '第3問' }[question.section],
            })));
        return { ...citation, year, exerciseCount, mockQuestions, url: `${source.url}#page=${citation.page}` };
      });
    return { ...item, citations };
  });
}
