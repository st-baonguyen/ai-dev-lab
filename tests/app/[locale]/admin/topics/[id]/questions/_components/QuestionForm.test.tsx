import { screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestionForm } from '@/app/[locale]/admin/topics/[id]/questions/_components/QuestionForm';
import {
  createQuestionAction,
  updateQuestionAction,
} from '@/app/[locale]/admin/topics/[id]/questions/actions';
import messages from '@/core/i18n/messages/vi.json';
import type { ActionResult } from '@/shared/types/api';
import { renderUi } from '@/tests/support/render';

const push = vi.hoisted(() => vi.fn());
type LinkProps = ComponentProps<'a'> & {
  onNavigate?: (event: { preventDefault: () => void }) => void;
};
vi.mock('@/core/i18n/navigation', async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ push }),
  Link: ({ onNavigate, ...props }: LinkProps) => (
    <a
      {...props}
      onClick={(event) => {
        onNavigate?.(event);
        event.preventDefault();
      }}
    />
  ),
}));
vi.mock('@/app/[locale]/admin/topics/[id]/questions/actions', () => ({
  createQuestionAction: vi.fn(),
  updateQuestionAction: vi.fn(),
}));

const create = vi.mocked(createQuestionAction);
const update = vi.mocked(updateQuestionAction);
const t = messages.AdminQuestions;
const topic = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 0,
};
const ANSWERS = ['할아버지', '할머니', '삼촌', '이모'];
const question = {
  id: '00000000-0000-7000-8000-000000000201',
  topicId: topic.id,
  text: 'Ai là bố của bố?',
  explanation: 'Bố của bố là 할아버지.',
  options: ANSWERS.map((text, index) => ({
    id: String(index),
    text,
    isCorrect: index === 0,
  })),
  isRetired: false,
  hasAttempts: false,
};

type User = ReturnType<typeof renderUi>['user'];
type Control = HTMLInputElement | HTMLTextAreaElement;
const numbered = (text: string, number: number) =>
  text.replace('{number}', String(number));
const field = (label: string) => screen.getByLabelText<Control>(label);
const answer = (number: number) => field(numbered(t.fieldOption, number));
const answers = () => [1, 2, 3, 4].map(answer);
const radio = (number: number) =>
  screen.getByRole<HTMLInputElement>('radio', {
    name: numbered(t.markCorrect, number),
  });
const radios = () => screen.getAllByRole<HTMLInputElement>('radio');
const save = () => screen.getByRole('button', { name: messages.Common.save });
const cancel = () => screen.getByRole('link', { name: messages.Common.cancel });

async function fillIn(user: User, texts = ANSWERS) {
  await user.type(field(t.fieldText), 'Ai là bố của bố?');
  for (const [index, text] of texts.entries())
    await user.type(answer(index + 1), text);
  await user.type(field(t.fieldExplanation), 'Bố của bố là 할아버지.');
}

beforeEach(() => {
  push.mockReset();
  create.mockReset().mockResolvedValue({ ok: true, data: undefined });
  update.mockReset().mockResolvedValue({ ok: true, data: undefined });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('QuestionForm for a new question', () => {
  it('adds the question, empties the form and goes to the list', async () => {
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await fillIn(user);
    await user.click(radio(3));
    await user.click(save());

    expect(await screen.findByText(t.created)).toBeTruthy();
    expect(create.mock.calls).toEqual([
      [
        topic.id,
        {
          text: 'Ai là bố của bố?',
          options: ANSWERS.map((text) => ({ text })),
          correctOption: 2,
          explanation: 'Bố của bố là 할아버지.',
        },
      ],
    ]);
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
    expect(push).toHaveBeenCalledWith(`/admin/topics/${topic.id}/questions`);
    expect(
      [field(t.fieldText), ...answers(), field(t.fieldExplanation)].map(
        ({ value }) => value,
      ),
    ).toEqual(Array(6).fill(''));
    expect(radios().map(({ checked }) => checked)).toEqual(
      Array(4).fill(false),
    );
  });

  it('asks for the correct answer in its own words, until one is chosen', async () => {
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await fillIn(user);
    expect(screen.queryByText(t.correctRequired)).toBeNull();
    await user.click(save());

    expect(await screen.findByText(t.correctRequired)).toBeTruthy();
    expect(screen.queryByText(messages.Validation.notANumber)).toBeNull();
    expect(create).not.toHaveBeenCalled();

    await user.click(radio(1));
    await waitFor(() =>
      expect(screen.queryByText(t.correctRequired)).toBeNull(),
    );
  });

  it('does not submit without the texts, and goes to the first one', async () => {
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await user.click(save());

    expect(
      await screen.findAllByText(messages.Validation.required),
    ).toHaveLength(6);
    expect(document.activeElement).toBe(field(t.fieldText));
    expect(create).not.toHaveBeenCalled();
  });

  it('drops the error of a repeated answer when the other one is corrected', async () => {
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await fillIn(user, ['할머니', '할머니', '삼촌', '이모']);
    expect(await screen.findByText(messages.Validation.duplicate)).toBeTruthy();
    expect(answer(2).getAttribute('aria-invalid')).toBe('true');

    await user.clear(answer(1));
    await user.type(answer(1), '할아버지');

    await waitFor(() =>
      expect(screen.queryByText(messages.Validation.duplicate)).toBeNull(),
    );
  });

  it('locks everything while the question is being saved', async () => {
    const saved = Promise.withResolvers<ActionResult>();
    create.mockReturnValue(saved.promise);
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await fillIn(user);
    await user.click(radio(1));
    await user.click(save());

    await waitFor(() => expect(create).toHaveBeenCalled());
    await user.type(answer(1), '!');
    await user.type(field(t.fieldText), '!');
    await user.click(radio(2));
    expect(answer(1).value).toBe('할아버지');
    expect(field(t.fieldText).value).toBe('Ai là bố của bố?');
    expect(radio(1).checked).toBe(true);

    saved.resolve({ ok: true, data: undefined });
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
  });

  it('shows what the server refuses at its field and keeps the text', async () => {
    create.mockResolvedValue({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        reason: 'VALIDATION_ERROR',
        message: '',
        fieldErrors: { 'options.3.text': [{ key: 'duplicate' }] },
      },
    });
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await fillIn(user);
    await user.click(radio(4));
    await user.click(save());

    expect(await screen.findByText(messages.Validation.duplicate)).toBeTruthy();
    expect(answer(4).getAttribute('aria-invalid')).toBe('true');
    expect(answers().map(({ value }) => value)).toEqual(ANSWERS);
    expect(radio(4).checked).toBe(true);
    expect(push).not.toHaveBeenCalled();
  });

  it('says so when the server cannot be reached, and keeps the text', async () => {
    create.mockRejectedValue(new TypeError('Failed to fetch'));
    const { user } = renderUi(<QuestionForm topic={topic} />);
    await fillIn(user);
    await user.click(radio(1));
    await user.click(save());

    expect((await screen.findByRole('alert')).textContent).toContain(
      messages.Toast.connectionError,
    );
    expect(field(t.fieldText).value).toBe('Ai là bố của bố?');
    expect(push).not.toHaveBeenCalled();
  });

  it('asks before it drops a choice, but not when nothing was entered', async () => {
    const confirm = vi.fn(() => true);
    vi.stubGlobal('confirm', confirm);
    const { user } = renderUi(<QuestionForm topic={topic} />);

    await user.click(cancel());
    expect(confirm).not.toHaveBeenCalled();

    await user.click(radio(2));
    await user.click(cancel());
    expect(confirm).toHaveBeenCalledWith(messages.UnsavedChanges.confirm);
    expect(radio(2).checked).toBe(false);
  });
});

describe('QuestionForm for an existing question', () => {
  const saved = {
    text: question.text,
    options: ANSWERS.map((text) => ({ text })),
    correctOption: 0,
    explanation: question.explanation,
  };
  const replace = async (user: User, control: Control, text: string) => {
    await user.clear(control);
    await user.type(control, text);
  };

  it('starts with the saved question, saves the changes and goes to the list', async () => {
    const { user } = renderUi(
      <QuestionForm topic={topic} question={question} />,
    );
    expect(field(t.fieldText).value).toBe(question.text);
    expect(answers().map(({ value }) => value)).toEqual(ANSWERS);
    expect(radio(1).checked).toBe(true);
    expect(field(t.fieldExplanation).value).toBe(question.explanation);

    await replace(user, answer(4), '고모');
    await user.click(radio(4));
    await user.click(save());

    expect(await screen.findByText(t.updated)).toBeTruthy();
    expect(update.mock.calls).toEqual([
      [
        question.id,
        {
          ...saved,
          options: ['할아버지', '할머니', '삼촌', '고모'].map((text) => ({
            text,
          })),
          correctOption: 3,
        },
      ],
    ]);
    expect(create).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(`/admin/topics/${topic.id}/questions`),
    );
  });

  it('locks the answers of a question with attempts, but not its texts', async () => {
    const { user } = renderUi(
      <QuestionForm
        topic={topic}
        question={{ ...question, hasAttempts: true }}
      />,
    );
    expect(screen.getByText(t.answersLocked)).toBeTruthy();
    expect(screen.queryByText(t.optionsHint)).toBeNull();

    await user.type(answer(1), '!');
    await user.click(radio(2));
    await replace(user, field(t.fieldText), 'Bố của bố là ai?');
    await replace(user, field(t.fieldExplanation), 'Là 할아버지.');
    await user.click(save());

    await waitFor(() =>
      expect(update.mock.calls).toEqual([
        [
          question.id,
          { ...saved, text: 'Bố của bố là ai?', explanation: 'Là 할아버지.' },
        ],
      ]),
    );
  });

  it('explains when someone answered the question in the meantime, and keeps the text', async () => {
    update.mockResolvedValue({
      ok: false,
      error: {
        code: 'BUSINESS_RULE',
        reason: 'QUESTION_ANSWERS_LOCKED',
        message: '',
      },
    });
    const { user } = renderUi(
      <QuestionForm topic={topic} question={question} />,
    );
    await replace(user, field(t.fieldText), 'Bố của bố là ai?');
    await user.click(radio(2));
    await user.click(save());

    expect((await screen.findByRole('alert')).textContent).toContain(
      messages.Errors.QUESTION_ANSWERS_LOCKED,
    );
    expect(field(t.fieldText).value).toBe('Bố của bố là ai?');
    expect(push).not.toHaveBeenCalled();
  });

  it('does not undo a change that was saved somewhere else', async () => {
    const { user, rerender } = renderUi(
      <QuestionForm topic={topic} question={question} />,
    );
    await replace(user, field(t.fieldText), 'Bố của bố là ai?');

    rerender(
      <QuestionForm
        topic={topic}
        question={{
          ...question,
          options: question.options.map((option, index) => ({
            ...option,
            isCorrect: index === 1,
          })),
        }}
      />,
    );
    expect(radio(2).checked).toBe(true);
    await user.click(save());

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(question.id, {
        ...saved,
        text: 'Bố của bố là ai?',
        correctOption: 1,
      }),
    );
  });

  it('shows the saved question again when it was set back somewhere else', async () => {
    const { user, rerender } = renderUi(
      <QuestionForm topic={topic} question={question} />,
    );
    await user.click(radio(2));
    await replace(user, answer(3), '고모');
    await user.click(save());
    await waitFor(() => expect(push).toHaveBeenCalledOnce());

    rerender(<QuestionForm topic={topic} question={{ ...question }} />);

    expect(radio(1).checked).toBe(true);
    expect(answers().map(({ value }) => value)).toEqual(ANSWERS);
  });

  it('goes back to the retired questions from a retired one', async () => {
    const { user } = renderUi(
      <QuestionForm
        topic={topic}
        question={{ ...question, isRetired: true }}
      />,
    );
    const retiredList = `/admin/topics/${topic.id}/questions?status=retired`;
    expect(cancel().getAttribute('href')).toBe(retiredList);

    await user.click(save());

    await waitFor(() => expect(push).toHaveBeenCalledWith(retiredList));
  });
});
