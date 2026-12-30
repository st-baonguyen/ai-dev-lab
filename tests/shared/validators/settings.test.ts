import { describe, expect, it } from 'vitest';
import { testTimeLimitSchema } from '@/shared/validators/settings';

const accepts = (testTimeLimitMinutes: unknown) =>
  testTimeLimitSchema.safeParse({ testTimeLimitMinutes }).success;

describe('testTimeLimitSchema', () => {
  it.each([null, 1, 300])('accepts %s', (minutes) => {
    expect(accepts(minutes)).toBe(true);
  });

  it.each([undefined, Number.NaN, 0, -5, 1.5, 301, '30'])(
    'refuses %s',
    (minutes) => {
      expect(accepts(minutes)).toBe(false);
    },
  );
});
