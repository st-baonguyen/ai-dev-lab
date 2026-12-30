import { describe, expect, it } from 'vitest';
import UnknownPage from '@/app/[locale]/[...rest]/page';

describe('UnknownPage', () => {
  it('answers 404', () => {
    expect(() => UnknownPage()).toThrow(
      expect.objectContaining({ digest: expect.stringContaining('404') }),
    );
  });
});
