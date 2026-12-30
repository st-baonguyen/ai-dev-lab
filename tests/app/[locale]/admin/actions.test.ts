import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateTestTimeLimitAction } from '@/app/[locale]/admin/actions';
import { getCurrentUser } from '@/core/auth';
import { ForbiddenError } from '@/core/errors';
import { updateTestTimeLimit } from '@/core/services/settings.service';
import { UserRole } from '@/generated/prisma/browser';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('@/core/auth', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/core/services/settings.service', () => ({
  updateTestTimeLimit: vi.fn(),
}));

const currentUser = vi.mocked(getCurrentUser);
const update = vi.mocked(updateTestTimeLimit);
const actor = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };

beforeEach(() => {
  vi.mocked(refresh).mockReset();
  update.mockReset();
  currentUser.mockReset().mockResolvedValue(actor);
});

describe('updateTestTimeLimitAction', () => {
  it('saves the limit for the current user and reloads the page data', async () => {
    const values = { testTimeLimitMinutes: 30 };

    expect(await updateTestTimeLimitAction(values)).toMatchObject({ ok: true });
    expect(update).toHaveBeenCalledWith(values, actor);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('refuses a guest', async () => {
    currentUser.mockResolvedValue(null);

    expect(
      await updateTestTimeLimitAction({ testTimeLimitMinutes: 30 }),
    ).toMatchObject({ ok: false, error: { code: 'UNAUTHENTICATED' } });
    expect(update).not.toHaveBeenCalled();
  });

  it('refuses a value outside the limits', async () => {
    expect(
      await updateTestTimeLimitAction({ testTimeLimitMinutes: 0 }),
    ).toMatchObject({
      ok: false,
      error: { fieldErrors: { testTimeLimitMinutes: expect.anything() } },
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('returns a refusal of the service as a value', async () => {
    update.mockRejectedValue(new ForbiddenError());

    expect(
      await updateTestTimeLimitAction({ testTimeLimitMinutes: null }),
    ).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(refresh).not.toHaveBeenCalled();
  });
});
