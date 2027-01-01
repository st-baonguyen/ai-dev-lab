import { describe, expect, it } from 'vitest';
import { toFieldErrors } from '@/shared/utils/field-errors';
import {
  listQuestionsQuerySchema,
  questionSchema,
} from '@/shared/validators/question';

const options = (...texts: string[]) => texts.map((text) => ({ text }));
const input = {
  text: '다음 중 과일은 무엇입니까?',
  options: options('사과', '책상', '의자', '연필'),
  correctOption: 0,
  explanation: '사과만 과일입니다.',
};

function fieldErrors(changes: Record<string, unknown>) {
  const { error } = questionSchema.safeParse({ ...input, ...changes });
  return error && toFieldErrors(error);
}

describe('questionSchema', () => {
  it('trims every text and stores one form of each letter', () => {
    const raw = (text: string) => `  ${text.normalize('NFD')} `;

    expect(
      questionSchema.parse({
        ...input,
        text: raw(input.text),
        explanation: raw(input.explanation),
        options: input.options.map(({ text }) => ({ text: raw(text) })),
      }),
    ).toEqual(input);
  });

  it.each([
    ['text', 1000],
    ['explanation', 2000],
  ])('requires %s, up to %s characters', (field, max) => {
    expect(fieldErrors({ [field]: '  ' })).toEqual({
      [field]: [{ key: 'required' }],
    });
    expect(fieldErrors({ [field]: 'a'.repeat(max) })).toBeUndefined();
    expect(fieldErrors({ [field]: 'a'.repeat(max + 1) })).toEqual({
      [field]: [{ key: 'tooLong', params: { max } }],
    });
  });

  it('names the option that is empty or too long', () => {
    expect(
      fieldErrors({ options: options('사과', ' ', '의자', 'a'.repeat(301)) }),
    ).toEqual({
      'options.1.text': [{ key: 'required' }],
      'options.3.text': [{ key: 'tooLong', params: { max: 300 } }],
    });
  });

  it.each([
    [3, options('사과', '책상', '의자')],
    [5, options('사과', '책상', '의자', '연필', '가방')],
  ])('refuses %s options', (_count, wrong) => {
    expect(fieldErrors({ options: wrong })).toEqual({
      options: [{ key: 'wrongItemCount', params: { count: 4 } }],
    });
  });

  it('names every option that repeats an earlier one, spaces aside', () => {
    expect(
      fieldErrors({ options: options('사과', ' 사과 ', '의자', '사과') }),
    ).toEqual({
      'options.1.text': [{ key: 'duplicate' }],
      'options.3.text': [{ key: 'duplicate' }],
    });
  });

  it('names repeated options while another field is still missing', () => {
    expect(
      fieldErrors({
        options: options('사과', '사과', '의자', '연필'),
        correctOption: null,
        explanation: undefined,
      }),
    ).toMatchObject({
      'options.1.text': [{ key: 'duplicate' }],
      explanation: [{ key: 'required' }],
    });
  });

  it('does not call empty options repeated', () => {
    expect(fieldErrors({ options: options('사과', '', '의자', '') })).toEqual({
      'options.1.text': [{ key: 'required' }],
      'options.3.text': [{ key: 'required' }],
    });
  });

  it.each([undefined, null, -1, 4, 1.5])(
    'refuses %s as the correct option',
    (correctOption) => {
      expect(Object.keys(fieldErrors({ correctOption }) ?? {})).toEqual([
        'correctOption',
      ]);
    },
  );

  it('drops fields the form does not own', () => {
    expect(
      questionSchema.parse({ ...input, topicId: '1', retiredAt: null }),
    ).toEqual(input);
  });
});

describe('listQuestionsQuerySchema', () => {
  it('starts with the first page of the questions in use', () => {
    expect(listQuestionsQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      status: 'active',
    });
  });

  it('reads the values of a URL', () => {
    expect(
      listQuestionsQuerySchema.parse({ page: '3', status: 'retired' }),
    ).toEqual({ page: 3, pageSize: 20, status: 'retired' });
  });

  it.each([
    { page: '0' },
    { page: 'abc' },
    { page: '99999999999' },
    { page: ['1', '2'] },
    { pageSize: '101' },
    { status: 'deleted' },
  ])('refuses %j', (query) => {
    expect(listQuestionsQuerySchema.safeParse(query).success).toBe(false);
  });
});
