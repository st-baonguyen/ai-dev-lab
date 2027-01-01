import 'server-only';
import prisma from '@/core/db/prisma';
import {
  BusinessRuleError,
  ForbiddenError,
  NotFoundError,
} from '@/core/errors';
import { Prisma, UserRole } from '@/generated/prisma/client';
import type { Page } from '@/shared/types/api';
import type { Question, QuestionDetail } from '@/shared/types/question';
import type { Topic } from '@/shared/types/topic';
import type { CurrentUser } from '@/shared/types/user';
import { toPageMeta, toSkipTake } from '@/shared/utils/pagination';
import type {
  ListQuestionsQuery,
  QuestionInput,
} from '@/shared/validators/question';

const questionSelect = {
  id: true,
  topicId: true,
  text: true,
  explanation: true,
  retiredAt: true,
  options: {
    select: { id: true, text: true, isCorrect: true },
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.QuestionSelect;

// Only for one question at a time: in a list, Prisma ignores `take` in the SQL and loads every
// attempt of every question.
const questionDetailSelect = {
  ...questionSelect,
  attemptQuestions: { select: { id: true }, take: 1 },
} satisfies Prisma.QuestionSelect;

type QuestionRow = Prisma.QuestionGetPayload<{ select: typeof questionSelect }>;
type QuestionDetailRow = Prisma.QuestionGetPayload<{
  select: typeof questionDetailSelect;
}>;

function toQuestion({ retiredAt, ...question }: QuestionRow): Question {
  return { ...question, isRetired: retiredAt !== null };
}

function toQuestionDetail({
  attemptQuestions,
  ...row
}: QuestionDetailRow): QuestionDetail {
  return { ...toQuestion(row), hasAttempts: attemptQuestions.length > 0 };
}

async function findQuestions(
  topicId: string,
  { status, page, pageSize }: ListQuestionsQuery,
): Promise<Page<Question>> {
  const where: Prisma.QuestionWhereInput = {
    topicId,
    retiredAt: status === 'retired' ? { not: null } : null,
  };
  const [rows, total] = await prisma.$transaction([
    prisma.question.findMany({
      where,
      select: questionSelect,
      orderBy: { id: 'desc' },
      ...toSkipTake({ page, pageSize }),
    }),
    prisma.question.count({ where }),
  ]);
  return {
    data: rows.map(toQuestion),
    meta: toPageMeta(total, page, pageSize),
  };
}

async function findQuestionById(
  id: string,
  db: Prisma.TransactionClient = prisma,
): Promise<QuestionDetail | null> {
  const row = await db.question.findUnique({
    where: { id },
    select: questionDetailSelect,
  });
  return row && toQuestionDetail(row);
}

async function findTopicKind(id: string): Promise<Pick<Topic, 'isAll'> | null> {
  return prisma.topic.findUnique({ where: { id }, select: { isAll: true } });
}

async function insertQuestion(
  topicId: string,
  input: QuestionInput,
): Promise<Question> {
  try {
    const row = await prisma.question.create({
      data: {
        topicId,
        text: input.text,
        explanation: input.explanation,
        options: { create: toOptionRows(input) },
      },
      select: questionSelect,
    });
    return toQuestion(row);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === 'P2003'
    )
      throw new NotFoundError('Topic', topicId, { cause: err });
    throw err;
  }
}

async function updateQuestionRow(
  id: string,
  input: QuestionInput,
): Promise<Question> {
  return prisma.$transaction(async (tx) => {
    // An attempt that adds this question waits for the lock, so none can start between the check
    // and the write.
    await tx.$queryRaw`SELECT "id" FROM "Question" WHERE "id" = ${id}::uuid FOR UPDATE`;
    const question = await findQuestionById(id, tx);
    if (!question) throw new NotFoundError('Question', id);

    if (changesAnswers(question, input)) {
      if (!canChangeAnswers(question)) throw answersLocked(id);
      await replaceAnswers(tx, id, input);
    }
    const row = await tx.question.update({
      where: { id },
      data: { text: input.text, explanation: input.explanation },
      select: questionSelect,
    });
    return toQuestion(row);
  });
}

// Keeps the option ids, because attempts point at them.
async function replaceAnswers(
  tx: Prisma.TransactionClient,
  questionId: string,
  input: QuestionInput,
): Promise<void> {
  // First, because the database allows one correct option and checks that on every statement.
  await tx.questionOption.updateMany({
    where: { questionId, isCorrect: true },
    data: { isCorrect: false },
  });
  for (const { position, ...data } of toOptionRows(input)) {
    await tx.questionOption.update({
      where: { questionId_position: { questionId, position } },
      data,
      select: { id: true },
    });
  }
}

async function markRetired(id: string): Promise<boolean> {
  const { count } = await prisma.question.updateMany({
    where: { id, retiredAt: null },
    data: { retiredAt: new Date() },
  });
  return count > 0;
}

function answersLocked(id: string): BusinessRuleError {
  return new BusinessRuleError(
    `Question ${id} has attempts, so its answers cannot change.`,
    { reason: 'QUESTION_ANSWERS_LOCKED' },
  );
}

export function canManageQuestions(actor: CurrentUser): boolean {
  return actor.role === UserRole.SUPER_ADMIN;
}

export function canHoldQuestions(topic: Pick<Topic, 'isAll'>): boolean {
  return !topic.isAll;
}

export function canChangeAnswers(
  question: Pick<QuestionDetail, 'hasAttempts'>,
): boolean {
  return !question.hasAttempts;
}

type AnswersInput = Pick<QuestionInput, 'options' | 'correctOption'>;

export function toOptionRows({ options, correctOption }: AnswersInput) {
  return options.map(({ text }, position) => ({
    position,
    text,
    isCorrect: position === correctOption,
  }));
}

export function changesAnswers(
  { options }: Pick<Question, 'options'>,
  input: AnswersInput,
): boolean {
  return toOptionRows(input).some(
    ({ position, text, isCorrect }) =>
      text !== options[position]?.text ||
      isCorrect !== options[position]?.isCorrect,
  );
}

export async function listQuestions(
  topicId: string,
  query: ListQuestionsQuery,
  actor: CurrentUser,
): Promise<Page<Question>> {
  if (!canManageQuestions(actor)) throw new ForbiddenError();
  const result = await findQuestions(topicId, query);
  const { totalPages } = result.meta;
  return query.page > totalPages
    ? findQuestions(topicId, { ...query, page: totalPages })
    : result;
}

export async function getQuestion(
  id: string,
  actor: CurrentUser,
): Promise<QuestionDetail | null> {
  if (!canManageQuestions(actor)) throw new ForbiddenError();
  return findQuestionById(id);
}

export async function createQuestion(
  topicId: string,
  input: QuestionInput,
  actor: CurrentUser,
): Promise<Question> {
  if (!canManageQuestions(actor)) throw new ForbiddenError();
  const topic = await findTopicKind(topicId);
  if (!topic) throw new NotFoundError('Topic', topicId);
  if (!canHoldQuestions(topic))
    throw new BusinessRuleError(
      `Topic ${topicId} covers all topics and has no questions of its own.`,
    );
  return insertQuestion(topicId, input);
}

export async function updateQuestion(
  id: string,
  input: QuestionInput,
  actor: CurrentUser,
): Promise<Question> {
  if (!canManageQuestions(actor)) throw new ForbiddenError();
  return updateQuestionRow(id, input);
}

export async function retireQuestion(
  id: string,
  actor: CurrentUser,
): Promise<void> {
  if (!canManageQuestions(actor)) throw new ForbiddenError();
  if (await markRetired(id)) return;
  if (!(await findQuestionById(id))) throw new NotFoundError('Question', id);
}
