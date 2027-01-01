import { refresh } from 'next/cache';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createTopicAction,
  deleteTopicAction,
  updateTopicAction,
} from '@/app/[locale]/admin/topics/actions';
import { getCurrentUser } from '@/core/auth';
import { ForbiddenError } from '@/core/errors';
import {
  createTopic,
  deleteTopic,
  updateTopic,
} from '@/core/services/topic.service';
import { UserRole } from '@/generated/prisma/browser';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('@/core/auth', () => ({ getCurrentUser: vi.fn() }));
vi.mock('@/core/services/topic.service', () => ({
  createTopic: vi.fn(),
  deleteTopic: vi.fn(),
  updateTopic: vi.fn(),
}));

const currentUser = vi.mocked(getCurrentUser);
const actor = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };
const id = '00000000-0000-7000-8000-000000000102';
const values = {
  nameVi: 'Gia đình',
  nameEn: 'Family',
  nameKo: '가족',
  maxPerSet: 10,
};

const actions = [
  {
    name: 'createTopicAction',
    run: () => createTopicAction(values),
    runInvalid: () => createTopicAction({ ...values, nameVi: '' }),
    useCase: vi.mocked(createTopic),
    args: [values, actor],
  },
  {
    name: 'updateTopicAction',
    run: () => updateTopicAction(id, values),
    runInvalid: () => updateTopicAction(id, { ...values, maxPerSet: 0 }),
    useCase: vi.mocked(updateTopic),
    args: [id, values, actor],
  },
  {
    name: 'deleteTopicAction',
    run: () => deleteTopicAction(id),
    runInvalid: () => deleteTopicAction('1'),
    useCase: vi.mocked(deleteTopic),
    args: [id, actor],
  },
];

beforeEach(() => {
  vi.mocked(refresh).mockReset();
  actions.forEach(({ useCase }) => useCase.mockReset());
  currentUser.mockReset().mockResolvedValue(actor);
});

describe.each(actions)('$name', ({ run, runInvalid, useCase, args }) => {
  it('runs for the current user and reloads the page data', async () => {
    expect(await run()).toEqual({ ok: true, data: undefined });
    expect(useCase).toHaveBeenCalledWith(...args);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('refuses a guest', async () => {
    currentUser.mockResolvedValue(null);

    expect(await run()).toMatchObject({
      ok: false,
      error: { code: 'UNAUTHENTICATED' },
    });
    expect(useCase).not.toHaveBeenCalled();
  });

  it('refuses input that is not valid', async () => {
    expect(await runInvalid()).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(useCase).not.toHaveBeenCalled();
  });

  it('returns a refusal of the service as a value', async () => {
    useCase.mockRejectedValue(new ForbiddenError());

    expect(await run()).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('updateTopicAction', () => {
  it('refuses an id that is not a UUID', async () => {
    expect(await updateTopicAction('1', values)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(updateTopic).not.toHaveBeenCalled();
  });
});
