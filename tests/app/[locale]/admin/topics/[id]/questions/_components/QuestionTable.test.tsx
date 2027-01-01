import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { QuestionTable } from '@/app/[locale]/admin/topics/[id]/questions/_components/QuestionTable';
import messages from '@/core/i18n/messages/vi.json';
import { renderUi } from '@/tests/support/render';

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

describe('QuestionTable', () => {
  it.each([
    ['in use', 'active', false, t.statusActive],
    ['retired', 'retired', true, t.statusRetired],
  ] as const)(
    'shows a question that is %s with its correct answer only',
    (_, status, isRetired, label) => {
      renderUi(
        <QuestionTable
          questions={[{ ...question, isRetired }]}
          topicId={topicId}
          status={status}
        />,
      );

      const row = within(screen.getByRole('row', { name: /아버지의/ }));
      expect(row.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
        question.text,
        '할아버지',
        label,
      ]);
    },
  );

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
});
