import { screen, waitFor } from '@testing-library/react';
import { redirect } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SignOutButton } from '@/app/[locale]/_components/SignOutButton';
import { signOut } from '@/app/[locale]/login/actions';
import en from '@/core/i18n/messages/en.json';
import type { ActionResult } from '@/shared/types/api';
import { CatchError, renderUi } from '@/tests/support/render';

vi.mock('@/app/[locale]/login/actions', () => ({ signOut: vi.fn() }));

const signOutMock = vi.mocked(signOut);
const button = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: en.UserMenu.signOut });

beforeEach(() => {
  signOutMock.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('SignOutButton', () => {
  it('passes the current language and blocks a second click while waiting', async () => {
    const answer = Promise.withResolvers<ActionResult>();
    signOutMock.mockReturnValue(answer.promise);
    const { user } = renderUi(<SignOutButton />, 'en');

    await user.click(button());
    expect(button().disabled).toBe(true);
    await user.click(button());

    expect(signOutMock.mock.calls).toEqual([['en']]);
    // React keeps every later transition waiting for one that never ends, also in other tests.
    answer.resolve({ ok: true, data: undefined });
    await waitFor(() => expect(button().disabled).toBe(false));
  });

  it('shows the error the action returns, and can be tried again', async () => {
    signOutMock.mockResolvedValue({
      ok: false,
      error: { code: 'INTERNAL_ERROR', reason: 'INTERNAL_ERROR', message: '' },
    });
    const { user } = renderUi(<SignOutButton />, 'en');

    await user.click(button());

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(en.Errors.INTERNAL_ERROR);
    await waitFor(() => expect(button().disabled).toBe(false));
  });

  it('says so when the server cannot be reached', async () => {
    signOutMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const { user } = renderUi(<SignOutButton />, 'en');

    await user.click(button());

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(en.Toast.connectionError);
  });

  it('hands a redirect to Next.js instead of showing an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    signOutMock.mockImplementation(async () => redirect('/next'));
    const onError = vi.fn();
    const { user } = renderUi(
      <CatchError onError={onError}>
        <SignOutButton />
      </CatchError>,
      'en',
    );

    await user.click(button());

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({
          digest: expect.stringContaining('NEXT_REDIRECT'),
        }),
      ),
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
