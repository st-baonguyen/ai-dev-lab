import { screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QuestionForm } from '@/app/[locale]/admin/topics/[id]/questions/_components/QuestionForm';
import { createQuestionAction } from '@/app/[locale]/admin/topics/[id]/questions/actions';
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
}));

const create = vi.mocked(createQuestionAction);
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
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('QuestionForm', () => {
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
