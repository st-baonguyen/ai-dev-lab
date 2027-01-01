import { screen } from '@testing-library/react';
import { use } from 'react';
import { describe, expect, it, vi } from 'vitest';
import EditTopicPage, {
  generateMetadata,
} from '@/app/[locale]/admin/topics/[id]/edit/page';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

const pending = vi.hoisted(() => new Promise<never>(() => {}));
vi.mock('@/app/[locale]/admin/topics/_components/EditTopic', () => ({
  EditTopic: () => use(pending),
}));
vi.mock('next-intl/server', () => import('@/tests/support/intl-server'));

const title = messages.AdminTopics.edit;

describe('EditTopicPage', () => {
  it('has a translated title', async () => {
    expect(await generateMetadata()).toEqual({ title });
  });

  it('shows only the heading and a loading state until the user is known', () => {
    renderUi(
      <EditTopicPage
        params={Promise.resolve({ locale: 'vi', id: '1' })}
        searchParams={Promise.resolve({})}
      />,
    );

    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByText(messages.Common.loading)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
