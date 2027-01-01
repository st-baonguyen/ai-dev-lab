import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TopicTable } from '@/app/[locale]/admin/topics/_components/TopicTable';
import { deleteTopicAction } from '@/app/[locale]/admin/topics/actions';
import messages from '@/core/i18n/messages/vi.json';
import type { ActionResult } from '@/shared/types/api';
import { renderUi } from '@/tests/support/render';

vi.mock('@/app/[locale]/admin/topics/actions', () => ({
  deleteTopicAction: vi.fn(),
}));

const action = vi.mocked(deleteTopicAction);
const t = messages.AdminTopics;
const all = {
  id: '00000000-0000-7000-8000-000000000101',
  nameVi: 'Tất cả',
  nameEn: 'All',
  nameKo: '전체',
  maxPerSet: 10,
  isAll: true,
  questionCount: 0,
};
const family = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 3,
};

const deleteButton = () =>
  screen.getByRole('button', {
    name: t.deleteLabel.replace('{name}', 'Gia đình'),
  });
const confirmButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t.deleteConfirm });

beforeEach(() => {
  action.mockReset().mockResolvedValue({ ok: true, data: undefined });
});

describe('TopicTable', () => {
  it('shows each topic with its names, numbers and links', () => {
    renderUi(<TopicTable topics={[all, family]} />);

    const row = screen.getByRole('row', { name: /Gia đình/ });
    expect(within(row).getByText('Family · 가족')).toBeTruthy();
    expect(within(row).getByText('15')).toBeTruthy();
    expect(
      within(row)
        .getByRole('link', { name: '3 câu hỏi của chủ đề Gia đình' })
        .getAttribute('href'),
    ).toBe(`/vi/admin/topics/${family.id}/questions`);
    expect(
      within(row)
        .getByRole('link', { name: t.editLabel.replace('{name}', 'Gia đình') })
        .getAttribute('href'),
    ).toBe(`/vi/admin/topics/${family.id}/edit`);
  });

  it('lets All be edited, but not deleted or given questions', () => {
    renderUi(<TopicTable topics={[all]} />);

    expect(
      screen.getAllByRole('link').map((link) => link.getAttribute('href')),
    ).toEqual([`/vi/admin/topics/${all.id}/edit`]);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('invites to add a topic when there is none', () => {
    renderUi(<TopicTable topics={[]} />);

    expect(screen.getByRole('heading', { name: t.emptyTitle })).toBeTruthy();
    expect(screen.getByRole('link', { name: t.new }).getAttribute('href')).toBe(
      '/vi/admin/topics/new',
    );
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('does nothing when the deletion is cancelled', async () => {
    const { user } = renderUi(<TopicTable topics={[family]} />);

    await user.click(deleteButton());
    await user.click(
      screen.getByRole('button', { name: messages.Common.cancel }),
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(action).not.toHaveBeenCalled();
  });

  it('deletes once after the confirmation', async () => {
    const answer = Promise.withResolvers<ActionResult>();
    action.mockReturnValue(answer.promise);
    const { user } = renderUi(<TopicTable topics={[family]} />);

    await user.click(deleteButton());
    await user.click(confirmButton());
    expect(confirmButton().disabled).toBe(true);
    answer.resolve({ ok: true, data: undefined });

    expect(
      await screen.findByText(t.deleted.replace('{name}', 'Gia đình')),
    ).toBeTruthy();
    expect(action.mock.calls).toEqual([[family.id]]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it.each([
    [
      'the topic still has questions',
      () =>
        action.mockResolvedValue({
          ok: false,
          error: {
            code: 'BUSINESS_RULE',
            reason: 'TOPIC_NOT_EMPTY',
            message: '',
          },
        }),
      messages.Errors.TOPIC_NOT_EMPTY,
    ],
    [
      'the server cannot be reached',
      () => action.mockRejectedValue(new TypeError('Failed to fetch')),
      messages.Toast.connectionError,
    ],
  ])('closes the dialog and explains when %s', async (_, arrange, text) => {
    arrange();
    const { user } = renderUi(<TopicTable topics={[family]} />);

    await user.click(deleteButton());
    await user.click(confirmButton());

    expect((await screen.findByRole('alert')).textContent).toContain(text);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
