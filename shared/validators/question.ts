import { z } from 'zod';
import { paginationSchema } from './common';

export const QUESTION_TEXT_MAX_LENGTH = 1000;
export const OPTION_TEXT_MAX_LENGTH = 300;
export const EXPLANATION_MAX_LENGTH = 2000;
export const OPTION_COUNT = 4;

const textSchema = (maxLength: number) =>
  z.string().trim().normalize().min(1).max(maxLength);

// The check sits on the list, not on the whole question: Zod would skip it there as long as another
// field is missing.
const optionsSchema = z
  .array(z.object({ text: textSchema(OPTION_TEXT_MAX_LENGTH) }))
  .length(OPTION_COUNT)
  .superRefine((options, ctx) => {
    options.forEach(({ text }, index) => {
      if (text === '') return;
      if (options.findIndex((option) => option.text === text) === index) return;
      ctx.addIssue({
        code: 'custom',
        path: [index, 'text'],
        params: { key: 'duplicate' },
      });
    });
  });

export const questionSchema = z.object({
  text: textSchema(QUESTION_TEXT_MAX_LENGTH),
  options: optionsSchema,
  correctOption: z
    .int()
    .min(0)
    .max(OPTION_COUNT - 1),
  explanation: textSchema(EXPLANATION_MAX_LENGTH),
});

export const listQuestionsQuerySchema = paginationSchema.extend({
  status: z.enum(['active', 'retired']).default('active'),
});

export type QuestionInput = z.infer<typeof questionSchema>;
export type ListQuestionsQuery = z.infer<typeof listQuestionsQuerySchema>;
