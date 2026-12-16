import type { MockExam } from './mock-grading';

export const mocks = Object.values(import.meta.glob<MockExam[]>('../data/mocks-*.json', {
  eager: true,
  import: 'default',
})).flat().sort((a, b) => a.id.localeCompare(b.id));
