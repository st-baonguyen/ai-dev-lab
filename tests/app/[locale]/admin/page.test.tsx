import { screen } from '@testing-library/react';
import { use } from 'react';
import { describe, expect, it, vi } from 'vitest';
import AdminPage, { generateMetadata } from '@/app/[locale]/admin/page';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

const pending = vi.hoisted(() => new Promise<never>(() => {}));
vi.mock('@/app/[locale]/admin/_components/AdminOverview', async (original) => ({
  ...(await original<object>()),
  AdminOverview: () => use(pending),
}));
vi.mock('@/core/auth', () => ({ requireSuperAdmin: vi.fn() }));
vi.mock('next-intl/server', () => import('@/tests/support/intl-server'));

describe('AdminPage', () => {
  it('has a translated title', async () => {
    expect(await generateMetadata()).toEqual({ title: messages.Admin.title });
  });

  it('shows only a loading state until the user is known', () => {
    renderUi(<AdminPage />);

    expect(screen.getByText(messages.Common.loading)).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
  });
});
