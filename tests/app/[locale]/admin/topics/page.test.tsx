import { screen } from '@testing-library/react';
import { use } from 'react';
import { describe, expect, it, vi } from 'vitest';
import AdminTopicsPage, {
  generateMetadata,
} from '@/app/[locale]/admin/topics/page';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

const pending = vi.hoisted(() => new Promise<never>(() => {}));
vi.mock('@/app/[locale]/admin/topics/_components/TopicList', () => ({
  TopicList: () => use(pending),
}));
vi.mock('next-intl/server', () => import('@/tests/support/intl-server'));

const title = messages.AdminTopics.title;

describe('AdminTopicsPage', () => {
  it('has a translated title', async () => {
    expect(await generateMetadata()).toEqual({ title });
  });

  it('shows no topics until the user is known', () => {
    renderUi(<AdminTopicsPage />);

    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByText(messages.Common.loading)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('links to the page that adds a topic', () => {
    renderUi(<AdminTopicsPage />);

    expect(
      screen
        .getByRole('link', { name: messages.AdminTopics.new })
        .getAttribute('href'),
    ).toBe('/vi/admin/topics/new');
  });
});
