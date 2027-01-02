import { screen } from '@testing-library/react';
import { use } from 'react';
import { describe, expect, it, vi } from 'vitest';
import AdminQuestionsPage, {
  generateMetadata,
} from '@/app/[locale]/admin/topics/[id]/questions/page';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

const pending = vi.hoisted(() => new Promise<never>(() => {}));
vi.mock(
  '@/app/[locale]/admin/topics/[id]/questions/_components/QuestionList',
  () => ({ QuestionList: () => use(pending) }),
);
vi.mock('next-intl/server', () => import('@/tests/support/intl-server'));

const t = messages.AdminQuestions;

describe('AdminQuestionsPage', () => {
  it('has a translated title', async () => {
    expect(await generateMetadata()).toEqual({ title: t.title });
  });

  it('shows no questions until the user is known', () => {
    renderUi(
      <AdminQuestionsPage
        params={Promise.resolve({ locale: 'vi', id: '1' })}
        searchParams={Promise.resolve({})}
      />,
    );

    expect(screen.getByRole('heading', { name: t.title })).toBeTruthy();
    expect(screen.getByText(messages.Common.loading)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(
      screen.getByRole('link', { name: t.backToTopics }).getAttribute('href'),
    ).toBe('/vi/admin/topics');
  });
});
