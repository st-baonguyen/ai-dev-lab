import { screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';
import { NewTopic } from '@/app/[locale]/admin/topics/_components/NewTopic';
import { requireSuperAdmin } from '@/core/auth';
import messages from '@/core/i18n/messages/vi.json';
import { UserRole } from '@/generated/prisma/browser';
import { renderUi } from '@/tests/support/render';

vi.mock('next/navigation', async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/vi/admin/topics',
  useParams: () => ({ locale: 'vi' }),
}));
vi.mock('@/core/auth', () => ({ requireSuperAdmin: vi.fn() }));
vi.mock('@/app/[locale]/admin/topics/actions', () => ({
  createTopicAction: vi.fn(),
}));

const guard = vi.mocked(requireSuperAdmin);

describe('NewTopic', () => {
  it('opens an empty form for a super admin', async () => {
    guard.mockResolvedValue({
      id: '1',
      name: 'Admin',
      role: UserRole.SUPER_ADMIN,
    });
    renderUi(await NewTopic());

    expect(
      screen.getByLabelText<HTMLInputElement>(messages.AdminTopics.fieldNameVi)
        .value,
    ).toBe('');
  });

  it('shows nothing for anyone the guard turns away', async () => {
    guard.mockImplementation(async () => notFound());

    await expect(NewTopic()).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
  });
});
