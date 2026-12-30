import { describe, expect, it } from 'vitest';
import { toFieldErrors } from '@/shared/utils/field-errors';
import { topicSchema } from '@/shared/validators/topic';

const input = {
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 10,
};

function fieldErrors(changes: Record<string, unknown>) {
  const { error } = topicSchema.safeParse({ ...input, ...changes });
  return error && toFieldErrors(error);
}

describe('topicSchema', () => {
  it('trims names and stores one form of each accented letter', () => {
    const decomposed = `  ${input.nameKo.normalize('NFD')} `;

    expect(topicSchema.parse({ ...input, nameKo: decomposed })).toEqual(input);
  });

  it.each(['nameVi', 'nameEn', 'nameKo'])('requires %s', (field) => {
    expect(fieldErrors({ [field]: '  ' })).toEqual({
      [field]: [{ key: 'required' }],
    });
    expect(fieldErrors({ [field]: 'a'.repeat(101) })).toEqual({
      [field]: [{ key: 'tooLong', params: { max: 100 } }],
    });
  });

  it.each([
    [null, 'notANumber'],
    [Number.NaN, 'notANumber'],
    [2.5, 'notAnInteger'],
    [0, 'numberTooSmall'],
    [101, 'numberTooBig'],
  ])('refuses %s questions per set', (maxPerSet, key) => {
    expect(fieldErrors({ maxPerSet })).toMatchObject({ maxPerSet: [{ key }] });
  });

  it.each([1, 100])('accepts %s questions per set', (maxPerSet) => {
    expect(fieldErrors({ maxPerSet })).toBeUndefined();
  });

  it('drops fields the form does not own', () => {
    expect(topicSchema.parse({ ...input, isAll: true })).toEqual(input);
  });
});
