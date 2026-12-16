import { z } from 'astro/zod';

export const lessonId = z.string().regex(/^g3-l-[a-z\d-]+$/);
const year = z.number().int().min(2000);
const ids = z.array(z.string().min(1));

export const lessonSchema = z.object({
  id: lessonId,
  grade: z.literal(3),
  partId: z.string(),
  chapterId: z.string(),
  order: z.number().int().positive(),
  title: z.string().min(1),
  objectives: z.array(z.object({ id: z.string(), text: z.string().min(1) })).min(1),
  minutes: z.number().int().positive(),
  applicableYears: z.array(year).min(1),
  prerequisiteConceptIds: ids,
  introducesConceptIds: ids.min(1),
  scopeIds: ids,
  exerciseIds: ids,
  sourceIds: ids,
  status: z.enum(['planned', 'prototype', 'written']),
  verification: z.enum(['pending', 'reviewed']),
  editorialNote: z.string().optional(),
});

export const lessonFrontmatter = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  lessonId,
  prototype: z.boolean().default(false),
});

const journalLine = z.object({
  account: z.string().min(1),
  side: z.enum(['debit', 'credit']),
  amountYen: z.number().int().positive(),
});

export const journalEntry = z.array(journalLine).min(2).refine((lines) => {
  const total = lines.reduce((sum, line) =>
    sum + (line.side === 'debit' ? line.amountYen : -line.amountYen), 0);
  return total === 0;
}, '借方と貸方の合計が一致する必要があります');

export const exerciseSchema = z.object({
  id: z.string().regex(/^g3-e-[a-z\d-]+$/),
  lessonId,
  prompt: z.string().min(1),
  explanation: z.string().min(1),
  answer: z.union([journalEntry, z.string().min(1)]),
  answerNote: z.string().min(1).optional(),
  commonError: z.string().min(1),
  scoring: z.array(z.object({
    criterion: z.string().min(1),
    points: z.number().int().positive(),
  })).min(1),
});

export const worksheetRows = z.array(z.object({
  account: z.string().min(1),
  group: z.enum(['position', 'result']),
  balance: z.number().int(),
  adjustment: z.number().int(),
})).min(1);
