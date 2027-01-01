import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canChangeAnswers,
  canHoldQuestions,
  canManageQuestions,
  changesAnswers,
  createQuestion,
  getQuestion,
  listQuestions,
  retireQuestion,
  toOptionRows,
  updateQuestion,
} from '@/core/services/question.service';
import { Prisma, UserRole } from '@/generated/prisma/client';

const db = vi.hoisted(() => ({
  question: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  questionOption: { update: vi.fn(), updateMany: vi.fn() },
  topic: { findUnique: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}));
vi.mock('@/core/db/prisma', () => ({ default: db }));

const admin = { id: '1', name: 'Admin', role: UserRole.SUPER_ADMIN };
const user = { id: '2', name: 'Alice', role: UserRole.USER };
const topicId = '00000000-0000-7000-8000-000000000102';
const id = '00000000-0000-7000-8000-000000000201';
const query = { page: 1, pageSize: 20, status: 'active' } as const;
const options = ['사과', '책상', '의자', '연필'].map((text, position) => ({
  id: `option-${position}`,
  text,
  isCorrect: position === 0,
}));
const input = {
  text: '다음 중 과일은 무엇입니까?',
  explanation: '사과만 과일입니다.',
  options: options.map(({ text }) => ({ text })),
  correctOption: 0,
};
const row = {
  id,
  topicId,
  text: input.text,
  explanation: input.explanation,
  options,
  retiredAt: null,
};
const question = {
  id,
  topicId,
  text: input.text,
  explanation: input.explanation,
  options,
  isRetired: false,
};
const freeRow = { ...row, attemptQuestions: [] };
const answeredRow = { ...row, attemptQuestions: [{ id: 'attempt-question' }] };

const writes = [
  db.question.create,
  db.question.update,
  db.question.updateMany,
  db.questionOption.update,
  db.questionOption.updateMany,
];

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((work) =>
    typeof work === 'function' ? work(db) : Promise.all(work),
  );
});

describe('rules', () => {
  it('lets only a super admin manage questions', () => {
    expect(canManageQuestions(admin)).toBe(true);
    expect(canManageQuestions(user)).toBe(false);
  });

  it('keeps questions out of All', () => {
    expect(canHoldQuestions({ isAll: false })).toBe(true);
    expect(canHoldQuestions({ isAll: true })).toBe(false);
  });

  it('locks the answers once someone has the question in an attempt', () => {
    expect(canChangeAnswers({ hasAttempts: false })).toBe(true);
    expect(canChangeAnswers({ hasAttempts: true })).toBe(false);
  });

  it('numbers the options in order and marks the chosen one as correct', () => {
    expect(toOptionRows({ ...input, correctOption: 2 })).toEqual([
      { position: 0, text: '사과', isCorrect: false },
      { position: 1, text: '책상', isCorrect: false },
      { position: 2, text: '의자', isCorrect: true },
      { position: 3, text: '연필', isCorrect: false },
    ]);
  });

  it.each([
    ['nothing', input, false],
    ['the correct option', { ...input, correctOption: 1 }, true],
    [
      'the text of an option',
      {
        ...input,
        options: [...input.options.slice(0, 3), { text: '가방' }],
      },
      true,
    ],
    [
      'the order of the options',
      { ...input, options: input.options.toReversed(), correctOption: 3 },
      true,
    ],
  ])('sees whether an edit changes %s', (_, edit, expected) => {
    expect(changesAnswers(question, edit)).toBe(expected);
  });
});

describe('a user who is not a super admin', () => {
  it.each([
    ['list', () => listQuestions(topicId, query, user)],
    ['read', () => getQuestion(id, user)],
    ['create', () => createQuestion(topicId, input, user)],
    ['update', () => updateQuestion(id, input, user)],
    ['retire', () => retireQuestion(id, user)],
  ])('cannot %s questions', async (_, act) => {
    await expect(act()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(db.question.findMany).not.toHaveBeenCalled();
    expect(db.question.findUnique).not.toHaveBeenCalled();
    writes.forEach((write) => expect(write).not.toHaveBeenCalled());
  });
});

describe('reading questions', () => {
  it('returns a page of questions and says which are retired', async () => {
    db.question.findMany.mockResolvedValue([
      row,
      { ...row, retiredAt: new Date() },
    ]);
    db.question.count.mockResolvedValue(22);

    expect(await listQuestions(topicId, query, admin)).toEqual({
      data: [question, { ...question, isRetired: true }],
      meta: { page: 1, pageSize: 20, total: 22, totalPages: 2 },
    });
  });

  it('falls back to the last page when the list got shorter', async () => {
    db.question.findMany.mockResolvedValueOnce([]).mockResolvedValue([row]);
    db.question.count.mockResolvedValue(20);

    expect(
      await listQuestions(topicId, { ...query, page: 2 }, admin),
    ).toMatchObject({ data: [question], meta: { page: 1, totalPages: 1 } });
  });

  it('returns an empty first page for a topic without questions', async () => {
    db.question.findMany.mockResolvedValue([]);
    db.question.count.mockResolvedValue(0);

    expect(await listQuestions(topicId, query, admin)).toEqual({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
    });
  });

  it.each([
    ['nobody', freeRow, false],
    ['someone', answeredRow, true],
  ])(
    'says whether %s has the question in an attempt',
    async (_, found, has) => {
      db.question.findUnique.mockResolvedValue(found);

      expect(await getQuestion(id, admin)).toEqual({
        ...question,
        hasAttempts: has,
      });
    },
  );

  it('returns null for a question that does not exist', async () => {
    db.question.findUnique.mockResolvedValue(null);

    expect(await getQuestion(id, admin)).toBeNull();
  });
});

describe('creating a question', () => {
  it('adds it to the topic', async () => {
    db.topic.findUnique.mockResolvedValue({ isAll: false });
    db.question.create.mockResolvedValue(row);

    expect(await createQuestion(topicId, input, admin)).toEqual(question);
  });

  it.each([
    ['is missing', null, 'NOT_FOUND'],
    ['is All', { isAll: true }, 'BUSINESS_RULE'],
  ])('is refused when the topic %s', async (_, topic, code) => {
    db.topic.findUnique.mockResolvedValue(topic);

    await expect(createQuestion(topicId, input, admin)).rejects.toMatchObject({
      code,
    });
    expect(db.question.create).not.toHaveBeenCalled();
  });

  it('says so when the topic is deleted in the meantime', async () => {
    db.topic.findUnique.mockResolvedValue({ isAll: false });
    db.question.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('', {
        code: 'P2003',
        clientVersion: '7',
      }),
    );

    await expect(createQuestion(topicId, input, admin)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('passes an unknown failure on unchanged', async () => {
    const failure = new Error('connection lost');
    db.topic.findUnique.mockResolvedValue({ isAll: false });
    db.question.create.mockRejectedValue(failure);

    await expect(createQuestion(topicId, input, admin)).rejects.toBe(failure);
  });
});

describe('updating a question', () => {
  const newAnswer = { ...input, correctOption: 1 };
  const newWords = { ...input, text: '과일을 고르세요.', explanation: '사과.' };

  it('changes the answers while nobody has the question in an attempt', async () => {
    const saved = options.map((option, position) => ({
      ...option,
      isCorrect: position === 1,
    }));
    db.question.findUnique.mockResolvedValue(freeRow);
    db.question.update.mockResolvedValue({ ...row, options: saved });

    expect(await updateQuestion(id, newAnswer, admin)).toEqual({
      ...question,
      options: saved,
    });
    expect(db.questionOption.update).toHaveBeenCalledTimes(4);
  });

  it('refuses new answers once someone has it in an attempt', async () => {
    db.question.findUnique.mockResolvedValue(answeredRow);

    await expect(updateQuestion(id, newAnswer, admin)).rejects.toMatchObject({
      code: 'BUSINESS_RULE',
      reason: 'QUESTION_ANSWERS_LOCKED',
    });
    writes.forEach((write) => expect(write).not.toHaveBeenCalled());
  });

  it('still changes the question and the explanation then', async () => {
    const { text, explanation } = newWords;
    db.question.findUnique.mockResolvedValue(answeredRow);
    db.question.update.mockResolvedValue({ ...row, text, explanation });

    expect(await updateQuestion(id, newWords, admin)).toEqual({
      ...question,
      text,
      explanation,
    });
    expect(db.questionOption.update).not.toHaveBeenCalled();
    expect(db.questionOption.updateMany).not.toHaveBeenCalled();
  });

  it('is refused when the question does not exist', async () => {
    db.question.findUnique.mockResolvedValue(null);

    await expect(updateQuestion(id, input, admin)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});

describe('retiring a question', () => {
  it('retires a question in use', async () => {
    db.question.updateMany.mockResolvedValue({ count: 1 });

    await expect(retireQuestion(id, admin)).resolves.toBeUndefined();
  });

  it('accepts a question that is retired already', async () => {
    db.question.updateMany.mockResolvedValue({ count: 0 });
    db.question.findUnique.mockResolvedValue({
      ...freeRow,
      retiredAt: new Date(),
    });

    await expect(retireQuestion(id, admin)).resolves.toBeUndefined();
  });

  it('is refused when the question does not exist', async () => {
    db.question.updateMany.mockResolvedValue({ count: 0 });
    db.question.findUnique.mockResolvedValue(null);

    await expect(retireQuestion(id, admin)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
