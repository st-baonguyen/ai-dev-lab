import { describe, expect, it } from 'vitest';
import { parseNumberInput } from '@/shared/utils/number-input';

describe('parseNumberInput', () => {
  it.each([null, undefined, '', '  '])('reads %j as no value', (value) => {
    expect(parseNumberInput(value)).toBeNull();
  });

  it.each([
    ['30', 30],
    [' 30 ', 30],
    [30, 30],
  ])('reads %j as %d', (value, number) => {
    expect(parseNumberInput(value)).toBe(number);
  });

  it.each(['-', '3o'])('does not mistake %j for no value', (value) => {
    expect(parseNumberInput(value)).toBeNaN();
  });
});
