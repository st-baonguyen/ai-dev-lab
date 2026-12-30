import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminOverview } from '@/app/[locale]/admin/_components/AdminOverview';
import { requireSuperAdmin } from '@/core/auth';
import messages from '@/core/i18n/messages/vi.json';
import { getTestTimeLimit } from '@/core/services/settings.service';
import { UserRole } from '@/generated/prisma/browser';
import { renderUi } from '@/tests/support/render';

vi.mock('@/core/auth', () => ({ requireSuperAdmin: vi.fn() }));
vi.mock('@/core/services/settings.service', () => ({
  getTestTimeLimit: vi.fn(),
}));
vi.mock('@/app/[locale]/admin/actions', () => ({
  updateTestTimeLimitAction: vi.fn(),
}));
vi.mock('next-intl/server', () => import('@/tests/support/intl-server'));

const guard = vi.mocked(requireSuperAdmin);
const limit = vi.mocked(getTestTimeLimit);

beforeEach(() => {
  limit.mockReset().mockResolvedValue(30);
});

describe('AdminOverview', () => {
  it('shows a super admin the area, the topics link and the time limit', async () => {
    guard.mockResolvedValue({
      id: '1',
      name: 'Alice',
      role: UserRole.SUPER_ADMIN,
    });
    renderUi(await AdminOverview());

    expect(
      screen.getByRole('heading', { level: 1, name: messages.Admin.title }),
    ).toBeTruthy();
    expect(screen.getByText(messages.Admin.description)).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: messages.Admin.topics })
        .getAttribute('href'),
    ).toBe('/vi/admin/topics');
    expect(screen.getByDisplayValue('30')).toBeTruthy();
  });

  it('renders nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(AdminOverview()).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
    expect(limit).not.toHaveBeenCalled();
  });
});
