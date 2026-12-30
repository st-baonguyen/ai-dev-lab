import { beforeEach, describe, expect, it, vi } from 'vitest';
import prisma from '@/core/db/prisma';
import {
  canDeleteTopic,
  canManageTopics,
  createTopic,
  deleteTopic,
  getTopic,
  listTopics,
  takenNameErrors,
  updateTopic,
} from '@/core/services/topic.service';
import { Prisma, UserRole } from '@/generated/prisma/client';

const db = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));
vi.mock('@/core/db/prisma', () => ({ default: { topic: db } }));

const admin = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };
const user = { id: '2', name: 'Alice', role: UserRole.USER };
const names = { nameVi: 'Gia đình', nameEn: 'Family', nameKo: '가족' };
const input = { ...names, maxPerSet: 10 };
const row = {
  ...input,
  id: '00000000-0000-7000-8000-000000000102',
  isAll: false,
  _count: { questions: 0 },
};
const topic = { ...input, id: row.id, isAll: false, questionCount: 0 };

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('', { code, clientVersion: '7' });

beforeEach(() => {
  Object.values(db).forEach((query) => query.mockReset());
});

describe('rules', () => {
  it('lets only a super admin manage topics', () => {
    expect(canManageTopics(admin)).toBe(true);
    expect(canManageTopics(user)).toBe(false);
  });

  it.each([
    [{ isAll: false, questionCount: 0 }, true],
    [{ isAll: false, questionCount: 1 }, false],
    [{ isAll: true, questionCount: 0 }, false],
  ])('for %j answers canDeleteTopic with %s', (candidate, expected) => {
    expect(canDeleteTopic(candidate)).toBe(expected);
  });

  it('names every field that another topic already uses', () => {
    const others = [
      { nameVi: 'Gia đình', nameEn: 'Home', nameKo: '집' },
      { nameVi: 'Nhà', nameEn: 'House', nameKo: '가족' },
    ];

    expect(takenNameErrors(names, others)).toEqual({
      nameVi: [{ key: 'taken' }],
      nameKo: [{ key: 'taken' }],
    });
    expect(takenNameErrors(names, [])).toEqual({});
  });
});

describe('reading topics', () => {
  it('returns topics with their number of questions', async () => {
    db.findMany.mockResolvedValue([{ ...row, _count: { questions: 3 } }]);

    expect(await listTopics()).toEqual([{ ...topic, questionCount: 3 }]);
  });

  it('returns null for a topic that does not exist', async () => {
    db.findUnique.mockResolvedValue(null);

    expect(await getTopic(topic.id)).toBeNull();
  });
});

describe('a user who is not a super admin', () => {
  it.each([
    ['create', () => createTopic(input, user)],
    ['update', () => updateTopic(topic.id, input, user)],
    ['delete', () => deleteTopic(topic.id, user)],
  ])('cannot %s a topic', async (_, act) => {
    await expect(act()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(prisma.topic.create).not.toHaveBeenCalled();
    expect(prisma.topic.update).not.toHaveBeenCalled();
    expect(prisma.topic.delete).not.toHaveBeenCalled();
  });
});

describe('a super admin', () => {
  it('creates and updates a topic', async () => {
    db.create.mockResolvedValue(row);
    db.update.mockResolvedValue({ ...row, maxPerSet: 20 });

    expect(await createTopic(input, admin)).toEqual(topic);
    expect(
      await updateTopic(topic.id, { ...input, maxPerSet: 20 }, admin),
    ).toEqual({ ...topic, maxPerSet: 20 });
  });

  it.each([
    ['creating', () => createTopic(input, admin)],
    ['updating', () => updateTopic(topic.id, input, admin)],
  ])('is told which name is taken when %s', async (_, act) => {
    db.create.mockRejectedValue(prismaError('P2002'));
    db.update.mockRejectedValue(prismaError('P2002'));
    db.findMany.mockResolvedValue([{ ...names, nameVi: 'Nhà', nameKo: '집' }]);

    await expect(act()).rejects.toMatchObject({
      code: 'CONFLICT',
      fieldErrors: { nameEn: [{ key: 'taken' }] },
    });
  });

  it('cannot update a topic that does not exist', async () => {
    db.update.mockRejectedValue(prismaError('P2025'));

    await expect(updateTopic(topic.id, input, admin)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('deletes a topic without questions', async () => {
    db.findUnique.mockResolvedValue(row);
    db.delete.mockResolvedValue({ id: topic.id });

    await expect(deleteTopic(topic.id, admin)).resolves.toBeUndefined();
    expect(prisma.topic.delete).toHaveBeenCalledOnce();
  });

  it.each([
    ['is missing', null, 'NOT_FOUND'],
    ['is All', { ...row, isAll: true }, 'BUSINESS_RULE'],
    ['has questions', { ...row, _count: { questions: 1 } }, 'TOPIC_NOT_EMPTY'],
  ])('cannot delete a topic that %s', async (_, found, reason) => {
    db.findUnique.mockResolvedValue(found);

    await expect(deleteTopic(topic.id, admin)).rejects.toMatchObject({
      reason,
    });
    expect(prisma.topic.delete).not.toHaveBeenCalled();
  });

  it.each([
    ['gets a question', 'P2003', 'TOPIC_NOT_EMPTY'],
    ['is deleted', 'P2025', 'NOT_FOUND'],
  ])(
    'is told so when the topic %s in the meantime',
    async (_, code, reason) => {
      db.findUnique.mockResolvedValue(row);
      db.delete.mockRejectedValue(prismaError(code));

      await expect(deleteTopic(topic.id, admin)).rejects.toMatchObject({
        reason,
      });
    },
  );

  it.each([
    ['create', () => createTopic(input, admin)],
    ['update', () => updateTopic(topic.id, input, admin)],
    ['delete', () => deleteTopic(topic.id, admin)],
  ])('sees an unknown failure of %s unchanged', async (_, act) => {
    const failure = new Error('connection lost');
    db.findUnique.mockResolvedValue(row);
    db.create.mockRejectedValue(failure);
    db.update.mockRejectedValue(failure);
    db.delete.mockRejectedValue(failure);

    await expect(act()).rejects.toBe(failure);
  });
});
