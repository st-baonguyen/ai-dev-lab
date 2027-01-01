import { screen } from '@testing-library/react';
import { use } from 'react';
import { describe, expect, it, vi } from 'vitest';
import NewTopicPage, {
  generateMetadata,
} from '@/app/[locale]/admin/topics/new/page';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

const pending = vi.hoisted(() => new Promise<never>(() => {}));
vi.mock('@/app/[locale]/admin/topics/_components/NewTopic', () => ({
  NewTopic: () => use(pending),
}));
vi.mock('next-intl/server', () => import('@/tests/support/intl-server'));

const title = messages.AdminTopics.new;

describe('NewTopicPage', () => {
  it('has a translated title', async () => {
    expect(await generateMetadata()).toEqual({ title });
  });

  it('shows only the heading and a loading state until the user is known', () => {
    renderUi(<NewTopicPage />);

    expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    expect(screen.getByText(messages.Common.loading)).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
