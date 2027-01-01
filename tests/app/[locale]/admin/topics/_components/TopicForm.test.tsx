import { screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TopicForm } from '@/app/[locale]/admin/topics/_components/TopicForm';
import {
  createTopicAction,
  updateTopicAction,
} from '@/app/[locale]/admin/topics/actions';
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
vi.mock('@/app/[locale]/admin/topics/actions', () => ({
  createTopicAction: vi.fn(),
  updateTopicAction: vi.fn(),
}));

const create = vi.mocked(createTopicAction);
const update = vi.mocked(updateTopicAction);
const t = messages.AdminTopics;
const topic = {
  id: '00000000-0000-7000-8000-000000000103',
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 15,
  isAll: false,
  questionCount: 0,
};

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const fields = () =>
  [t.fieldNameVi, t.fieldNameEn, t.fieldNameKo, t.fieldMaxPerSet].map(field);
const save = () => screen.getByRole('button', { name: messages.Common.save });
const range = (hint: string) =>
  hint.replace('{min}', '1').replace('{max}', '100');
const cancel = () => screen.getByRole('link', { name: messages.Common.cancel });

async function fillIn(user: ReturnType<typeof renderUi>['user']) {
  await user.type(field(t.fieldNameVi), 'Gia đình');
  await user.type(field(t.fieldNameEn), 'Family');
  await user.type(field(t.fieldNameKo), '가족');
}

beforeEach(() => {
  push.mockReset();
  create.mockReset().mockResolvedValue({ ok: true, data: undefined });
  update.mockReset().mockResolvedValue({ ok: true, data: undefined });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('TopicForm for a new topic', () => {
  it('creates the topic, empties the form and goes to the list', async () => {
    const { user } = renderUi(<TopicForm />);
    await fillIn(user);
    await user.click(save());

    expect(
      await screen.findByText(t.created.replace('{name}', 'Gia đình')),
    ).toBeTruthy();
    expect(create.mock.calls).toEqual([
      [{ nameVi: 'Gia đình', nameEn: 'Family', nameKo: '가족', maxPerSet: 10 }],
    ]);
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
    expect(push).toHaveBeenCalledWith('/admin/topics');
    expect(fields().map(({ value }) => value)).toEqual(['', '', '', '10']);
  });

  it('does not submit without the names', async () => {
    const { user } = renderUi(<TopicForm />);
    await user.click(save());

    expect(
      await screen.findAllByText(messages.Validation.required),
    ).toHaveLength(3);
    expect(create).not.toHaveBeenCalled();
  });

  it('locks the fields while the topic is being saved', async () => {
    const answer = Promise.withResolvers<ActionResult>();
    create.mockReturnValue(answer.promise);
    const { user } = renderUi(<TopicForm />);
    await fillIn(user);
    await user.click(save());

    await waitFor(() => expect(create).toHaveBeenCalled());
    expect(fields().map(({ readOnly }) => readOnly)).toEqual(
      Array(4).fill(true),
    );
    await user.type(field(t.fieldNameEn), ' life');
    expect(field(t.fieldNameEn).value).toBe('Family');

    answer.resolve({ ok: true, data: undefined });
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
  });

  it('keeps the fields locked until the list is open', async () => {
    const navigation = Promise.withResolvers<void>();
    push.mockReturnValue(navigation.promise);
    const { user } = renderUi(<TopicForm />);
    await fillIn(user);
    await user.click(save());

    await waitFor(() => expect(push).toHaveBeenCalledOnce());
    expect(fields().map(({ readOnly }) => readOnly)).toEqual(
      Array(4).fill(true),
    );

    navigation.resolve();
    await waitFor(() => expect(field(t.fieldNameVi).readOnly).toBe(false));
  });

  it('shows a taken name at its field, and lets the user correct it', async () => {
    create.mockResolvedValue({
      ok: false,
      error: {
        code: 'CONFLICT',
        reason: 'CONFLICT',
        message: '',
        fieldErrors: { nameEn: [{ key: 'taken' }] },
      },
    });
    const { user } = renderUi(<TopicForm />);
    await fillIn(user);
    await user.click(save());

    expect(await screen.findByText(messages.Validation.taken)).toBeTruthy();
    expect(field(t.fieldNameEn).getAttribute('aria-invalid')).toBe('true');
    expect(field(t.fieldNameEn).value).toBe('Family');
    expect(push).not.toHaveBeenCalled();

    await user.type(field(t.fieldNameEn), ' life');
    expect(field(t.fieldNameEn).value).toBe('Family life');
  });

  it('says so when the server cannot be reached, and keeps the text', async () => {
    create.mockRejectedValue(new TypeError('Failed to fetch'));
    const { user } = renderUi(<TopicForm />);
    await fillIn(user);
    await user.click(save());

    expect((await screen.findByRole('alert')).textContent).toContain(
      messages.Toast.connectionError,
    );
    expect(field(t.fieldNameVi).value).toBe('Gia đình');
    expect(push).not.toHaveBeenCalled();
  });

  it('asks before it drops what was typed', async () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal('confirm', confirm);
    const { user } = renderUi(<TopicForm />);
    await user.type(field(t.fieldNameEn), 'Family');

    await user.click(cancel());
    expect(confirm).toHaveBeenCalledWith(messages.UnsavedChanges.confirm);
    expect(field(t.fieldNameEn).value).toBe('Family');

    confirm.mockReturnValue(true);
    await user.click(cancel());
    expect(field(t.fieldNameEn).value).toBe('');
  });
});

describe('TopicForm for an existing topic', () => {
  async function setMaxPerSet(
    user: ReturnType<typeof renderUi>['user'],
    value: string,
  ) {
    await user.clear(field(t.fieldMaxPerSet));
    await user.type(field(t.fieldMaxPerSet), value);
  }

  it('starts with the saved values, saves the changes and goes to the list', async () => {
    const { user } = renderUi(<TopicForm topic={topic} />);
    expect(fields().map(({ value }) => value)).toEqual([
      'Gia đình',
      'Family',
      '가족',
      '15',
    ]);

    await setMaxPerSet(user, '20');
    await user.click(save());

    expect(
      await screen.findByText(t.updated.replace('{name}', 'Gia đình')),
    ).toBeTruthy();
    expect(update.mock.calls).toEqual([
      [
        topic.id,
        { nameVi: 'Gia đình', nameEn: 'Family', nameKo: '가족', maxPerSet: 20 },
      ],
    ]);
    expect(create).not.toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/topics'));
  });

  it('does not undo a rename that was saved somewhere else', async () => {
    const { user, rerender } = renderUi(<TopicForm topic={topic} />);
    await setMaxPerSet(user, '20');

    rerender(<TopicForm topic={{ ...topic, nameEn: 'Relatives' }} />);
    expect(field(t.fieldNameEn).value).toBe('Relatives');
    expect(field(t.fieldMaxPerSet).value).toBe('20');
    await user.click(save());

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(topic.id, {
        nameVi: 'Gia đình',
        nameEn: 'Relatives',
        nameKo: '가족',
        maxPerSet: 20,
      }),
    );
  });

  it('shows the first value again when it was set back somewhere else', async () => {
    const { user, rerender } = renderUi(<TopicForm topic={topic} />);
    await setMaxPerSet(user, '20');
    await user.click(save());
    await waitFor(() => expect(push).toHaveBeenCalledOnce());

    rerender(<TopicForm topic={{ ...topic }} />);

    expect(field(t.fieldMaxPerSet).value).toBe('15');
  });

  it('says that sets already split stay as they are', () => {
    renderUi(<TopicForm topic={topic} />);

    expect(screen.getByText(range(t.maxPerSetHintEdit))).toBeTruthy();
  });

  it('explains what the number means for All', () => {
    renderUi(<TopicForm topic={{ ...topic, isAll: true }} />);

    expect(screen.getByText(range(t.maxPerSetHintAll))).toBeTruthy();
  });
});
