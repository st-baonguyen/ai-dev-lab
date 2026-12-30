import { describe, expect, it } from 'vitest';
import { toPageMeta, toSkipTake } from '@/shared/utils/pagination';

describe('toSkipTake', () => {
  it('starts the first page at offset 0', () => {
    expect(toSkipTake({ page: 1, pageSize: 20 })).toEqual({
      skip: 0,
      take: 20,
    });
  });

  it('skips the rows of earlier pages', () => {
    expect(toSkipTake({ page: 3, pageSize: 10 })).toEqual({
      skip: 20,
      take: 10,
    });
  });
});

describe('toPageMeta', () => {
  it('rounds a partial last page up', () => {
    expect(toPageMeta(41, 1, 20)).toEqual({
      page: 1,
      pageSize: 20,
      total: 41,
      totalPages: 3,
    });
  });

  it('reports one page when there are no rows', () => {
    expect(toPageMeta(0, 1, 20).totalPages).toBe(1);
  });
});
