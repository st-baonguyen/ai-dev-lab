import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestionTable } from '@/app/[locale]/admin/topics/[id]/questions/_components/QuestionTable';
import { retireQuestionAction } from '@/app/[locale]/admin/topics/[id]/questions/actions';
import messages from '@/core/i18n/messages/vi.json';
import type { ActionResult } from '@/shared/types/api';
import { renderUi } from '@/tests/support/render';

vi.mock('@/app/[locale]/admin/topics/[id]/questions/actions', () => ({
  retireQuestionAction: vi.fn(),
}));

const action = vi.mocked(retireQuestionAction);
const t = messages.AdminQuestions;
const topicId = '00000000-0000-7000-8000-000000000103';
const base = `/vi/admin/topics/${topicId}/questions`;
const question = {
  id: '00000000-0000-7000-8000-000000000201',
  topicId,
  text: '아버지의 아버지는 누구예요?',
  explanation: 'Bố của bố là ông nội.',
  options: ['할머니', '삼촌', '할아버지', '이모'].map((text, index) => ({
    id: String(index),
    text,
    isCorrect: index === 2,
  })),
  isRetired: false,
};
const showInUse = () =>
  renderUi(
    <QuestionTable questions={[question]} topicId={topicId} status="active" />,
  );
const withText = (label: string) => label.replace('{text}', question.text);
const retireButton = () =>
  screen.getByRole('button', { name: withText(t.retireLabel) });
const confirmButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: t.retireConfirm });

beforeEach(() => {
  action.mockReset().mockResolvedValue({ ok: true, data: undefined });
});

describe('QuestionTable', () => {
  it.each([
    ['in use', 'active', false, t.statusActive],
    ['retired', 'retired', true, t.statusRetired],
  ] as const)(
    'shows a question that is %s with its correct answer only, and lets it be edited',
    (_, status, isRetired, label) => {
      renderUi(
        <QuestionTable
          questions={[{ ...question, isRetired }]}
          topicId={topicId}
          status={status}
        />,
      );

      const row = within(screen.getByRole('row', { name: /아버지의/ }));
      expect(
        row
          .getAllByRole('cell')
          .slice(0, 3)
          .map((cell) => cell.textContent),
      ).toEqual([question.text, '할아버지', label]);
      expect(
        row
          .getByRole('link', { name: withText(t.editLabel) })
          .getAttribute('href'),
      ).toBe(`${base}/${question.id}/edit`);
    },
  );

  it('does not offer to retire a question twice', () => {
    renderUi(
      <QuestionTable
        questions={[{ ...question, isRetired: true }]}
        topicId={topicId}
        status="retired"
      />,
    );

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('invites to add a question when none is in use', () => {
    renderUi(
      <QuestionTable questions={[]} topicId={topicId} status="active" />,
    );

    expect(
      screen.getByRole('heading', { name: t.emptyActiveTitle }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: t.new }).getAttribute('href')).toBe(
      `${base}/new`,
    );
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('leads back to the questions in use when none is retired', () => {
    renderUi(
      <QuestionTable questions={[]} topicId={topicId} status="retired" />,
    );

    expect(
      screen.getByRole('heading', { name: t.emptyRetiredTitle }),
    ).toBeTruthy();
    expect(
      screen.getByRole('link', { name: t.showActive }).getAttribute('href'),
    ).toBe(base);
  });

  it('names the question and warns that it cannot come back, and does nothing when cancelled', async () => {
    const { user } = showInUse();

    await user.click(retireButton());
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByText(question.text)).toBeTruthy();
    expect(dialog.getByText(t.retireDescription)).toBeTruthy();
    await user.click(
      dialog.getByRole('button', { name: messages.Common.cancel }),
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(action).not.toHaveBeenCalled();
  });

  it('retires once after the confirmation', async () => {
    const answer = Promise.withResolvers<ActionResult>();
    action.mockReturnValue(answer.promise);
    const { user } = showInUse();

    await user.click(retireButton());
    await user.click(confirmButton());
    expect(confirmButton().disabled).toBe(true);
    answer.resolve({ ok: true, data: undefined });

    expect(await screen.findByText(t.retired)).toBeTruthy();
    expect(action.mock.calls).toEqual([[question.id]]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it.each([
    [
      'the question is gone',
      () =>
        action.mockResolvedValue({
          ok: false,
          error: { code: 'NOT_FOUND', reason: 'NOT_FOUND', message: '' },
        }),
      messages.Errors.NOT_FOUND,
    ],
    [
      'the server cannot be reached',
      () => action.mockRejectedValue(new TypeError('Failed to fetch')),
      messages.Toast.connectionError,
    ],
  ])('closes the dialog and explains when %s', async (_, arrange, text) => {
    arrange();
    const { user } = showInUse();

    await user.click(retireButton());
    await user.click(confirmButton());

    expect((await screen.findByRole('alert')).textContent).toContain(text);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
