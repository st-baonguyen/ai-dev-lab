import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import messages from '@/core/i18n/messages/vi.json';
import { Pagination } from '@/shared/components/ui/Pagination';
import { renderUi } from '@/tests/support/render';

const t = messages.Pagination;
const hrefFor = (page: number) => `/history?page=${page}`;
const href = (name: string) =>
  screen.queryByRole('link', { name })?.getAttribute('href') ?? null;

describe('Pagination', () => {
  it.each([
    ['the first page', 1, null, '/vi/history?page=2'],
    ['a page in between', 2, '/vi/history?page=1', '/vi/history?page=3'],
    ['the last page', 3, '/vi/history?page=2', null],
  ])('links to the neighbours of %s', (_, page, previous, next) => {
    renderUi(<Pagination page={page} totalPages={3} hrefFor={hrefFor} />);

    expect(href(t.previous)).toBe(previous);
    expect(href(t.next)).toBe(next);
    expect(screen.getByText(`Trang ${page} / 3`)).toBeTruthy();
  });

  it('shows nothing when everything fits on one page', () => {
    renderUi(<Pagination page={1} totalPages={1} hrefFor={hrefFor} />);

    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
