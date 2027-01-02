import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQuestionAction } from '@/app/[locale]/admin/topics/[id]/questions/actions';
import { getCurrentUser } from '@/core/auth';
import { ForbiddenError } from '@/core/errors';
import { createQuestion } from '@/core/services/question.service';
import { UserRole } from '@/generated/prisma/browser';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('@/core/auth', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/core/services/question.service', () => ({
  createQuestion: vi.fn(),
}));

const currentUser = vi.mocked(getCurrentUser);
const create = vi.mocked(createQuestion);
const actor = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };
const topicId = '00000000-0000-7000-8000-000000000102';
const values = {
  text: '학교에서 공부해요.',
  options: [
    { text: '학교' },
    { text: '병원' },
    { text: '시장' },
    { text: '공원' },
  ],
  correctOption: 0,
  explanation: 'Trường học là 학교.',
};

beforeEach(() => {
  vi.mocked(refresh).mockReset();
  create.mockReset();
  currentUser.mockReset().mockResolvedValue(actor);
});

describe('createQuestionAction', () => {
  it('adds the question for the current user and reloads the page data', async () => {
    expect(await createQuestionAction(topicId, values)).toEqual({
      ok: true,
      data: undefined,
    });
    expect(create).toHaveBeenCalledWith(topicId, values, actor);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('refuses a guest', async () => {
    currentUser.mockResolvedValue(null);

    expect(await createQuestionAction(topicId, values)).toMatchObject({
      ok: false,
      error: { code: 'UNAUTHENTICATED' },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ['a topic id that is not a UUID', '1', values],
    [
      'a question without a correct answer',
      topicId,
      { ...values, correctOption: undefined },
    ],
  ])('refuses %s', async (_, id, input) => {
    expect(await createQuestionAction(id, input)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('returns a refusal of the service as a value', async () => {
    create.mockRejectedValue(new ForbiddenError());

    expect(await createQuestionAction(topicId, values)).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});
