import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleSwitcher } from '@/app/[locale]/_components/LocaleSwitcher';
import { renderUi } from '@/tests/support/render';

const url = vi.hoisted(() => ({ pathname: '', query: '' }));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => url.pathname,
  useSearchParams: () => new URLSearchParams(url.query),
}));

const links = () =>
  screen.getAllByRole('link').map((link) => link.getAttribute('href'));

beforeEach(() => {
  url.pathname = '/en/login';
  url.query = '';
});

describe('LocaleSwitcher', () => {
  it('links to the same page in every language', () => {
    renderUi(<LocaleSwitcher />, 'en');
    expect(links()).toEqual(['/vi/login', '/en/login', '/ko/login']);
  });

  it('keeps the query', () => {
    url.query = 'error=access_denied';
    renderUi(<LocaleSwitcher />, 'en');
    expect(links()).toContain('/ko/login?error=access_denied');
  });

  it('marks only the current language', () => {
    renderUi(<LocaleSwitcher />, 'en');
    const current = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'true');
    expect(current.map((link) => link.textContent)).toEqual(['English']);
  });
});
