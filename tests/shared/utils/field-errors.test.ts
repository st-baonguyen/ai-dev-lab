import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { FieldError } from '@/shared/types/api';
import { toFieldError, toFieldErrors } from '@/shared/utils/field-errors';

function errorsOf(schema: z.ZodType, value: unknown): FieldError[] | undefined {
  const result = z.object({ field: schema }).safeParse({ field: value });
  return result.success
    ? undefined
    : toFieldErrors(result.error as z.ZodError).field;
}

describe('toFieldErrors', () => {
  it.each<[string, z.ZodType, unknown, FieldError]>([
    ['a missing text', z.string(), undefined, { key: 'required' }],
    ['an empty text', z.string().trim().min(1), ' ', { key: 'required' }],
    ['an empty number box', z.number(), NaN, { key: 'notANumber' }],
    ['a decimal number', z.int(), 1.5, { key: 'notAnInteger' }],
    [
      'a text under the minimum',
      z.string().min(3),
      'ab',
      { key: 'tooShort', params: { min: 3 } },
    ],
    [
      'a text over the maximum',
      z.string().max(200),
      'a'.repeat(201),
      { key: 'tooLong', params: { max: 200 } },
    ],
    [
      'a text of the wrong length',
      z.string().length(4),
      'abc',
      { key: 'wrongLength', params: { length: 4 } },
    ],
    [
      'a number under the minimum',
      z.number().min(1),
      0,
      { key: 'numberTooSmall', params: { min: 1 } },
    ],
    [
      'a number over the maximum',
      z.int().max(50),
      51,
      { key: 'numberTooBig', params: { max: 50 } },
    ],
    [
      'too few items',
      z.array(z.string()).min(2),
      ['a'],
      { key: 'tooFewItems', params: { min: 2 } },
    ],
    [
      'too many items',
      z.array(z.string()).max(1),
      ['a', 'b'],
      { key: 'tooManyItems', params: { max: 1 } },
    ],
    [
      'the wrong number of items',
      z.array(z.string()).length(4),
      ['a'],
      { key: 'wrongItemCount', params: { count: 4 } },
    ],
  ])('describes %s with its limit', (_case, schema, value, expected) => {
    expect(errorsOf(schema, value)).toEqual([expected]);
  });

  it.each<[string, z.ZodType, unknown]>([
    ['an unknown option', z.enum(['a', 'b']), 'c'],
    ['a wrong format', z.url(), 'not a url'],
    ['a custom rule', z.string().refine(() => false), 'a'],
    ['a limit that excludes its own value', z.number().positive(), 0],
    ['a date limit', z.date().min(new Date(1)), new Date(0)],
  ])('falls back to invalid for %s', (_case, schema, value) => {
    expect(errorsOf(schema, value)).toEqual([{ key: 'invalid' }]);
  });

  it('names a repeated value when the rule says so', () => {
    const schema = z.string().superRefine((_text, ctx) => {
      ctx.addIssue({ code: 'custom', params: { key: 'duplicate' } });
    });

    expect(errorsOf(schema, 'a')).toEqual([{ key: 'duplicate' }]);
  });

  it('keys nested fields by their full path', () => {
    const schema = z.object({
      options: z.array(z.object({ text: z.string().max(3) })),
    });
    const result = schema.safeParse({
      options: [{ text: 'ok' }, { text: 'too long' }],
    });

    expect(toFieldErrors(result.error as z.ZodError)).toEqual({
      'options.1.text': [{ key: 'tooLong', params: { max: 3 } }],
    });
  });

  it('keeps every error of a field, and puts input-wide ones under root', () => {
    const schema = z
      .object({
        name: z
          .string()
          .min(3)
          .regex(/^[a-z]+$/),
      })
      .refine(() => false, { when: () => true });
    const result = schema.safeParse({ name: '1' });

    expect(toFieldErrors(result.error as z.ZodError)).toEqual({
      name: [{ key: 'tooShort', params: { min: 3 } }, { key: 'invalid' }],
      root: [{ key: 'invalid' }],
    });
  });

  it('keeps an error whose path is __proto__', () => {
    const error = new z.ZodError([
      { code: 'custom', path: ['__proto__'], message: '' },
    ]);

    expect(Object.keys(toFieldErrors(error))).toEqual(['__proto__']);
  });
});

describe('toFieldError', () => {
  it("gives a form's error function the same result as the server", () => {
    const schema = z.object({
      name: z.string(),
      title: z.string().max(3),
      count: z.number().min(1),
    });
    const input = { title: 'long', count: 0 };

    const inForm = schema
      .safeParse(input, {
        error: (issue) => JSON.stringify(toFieldError(issue)),
      })
      .error?.issues.map((issue): unknown => JSON.parse(issue.message));

    const onServer = schema.safeParse(input);
    expect(inForm).toHaveLength(3);
    expect(inForm).toEqual(
      Object.values(toFieldErrors(onServer.error as z.ZodError)).flat(),
    );
  });
});
