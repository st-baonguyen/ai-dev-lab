import "server-only";
import prisma from "@/core/db/prisma";
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/core/errors";
import { Prisma, QuizSetKind, UserRole } from "@/generated/prisma/client";
import type { FieldErrors } from "@/shared/types/api";
import type { Topic, TopicNames } from "@/shared/types/topic";
import type { CurrentUser } from "@/shared/types/user";
import type { TopicInput } from "@/shared/validators/topic";

const topicNamesSelect = {
  nameVi: true,
  nameEn: true,
  nameKo: true,
} satisfies Prisma.TopicSelect;

const topicSelect = {
  ...topicNamesSelect,
  id: true,
  maxPerSet: true,
  isAll: true,
  _count: { select: { questions: true } },
} satisfies Prisma.TopicSelect;

type TopicRow = Prisma.TopicGetPayload<{ select: typeof topicSelect }>;

function toTopic({ _count, ...topic }: TopicRow): Topic {
  return { ...topic, questionCount: _count.questions };
}

function hasPrismaCode(err: unknown, code: string): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === code
  );
}

async function findTopics(): Promise<Topic[]> {
  const rows = await prisma.topic.findMany({
    select: topicSelect,
    orderBy: [{ isAll: "desc" }, { id: "asc" }],
  });
  return rows.map(toTopic);
}

async function findTopicById(id: string): Promise<Topic | null> {
  const row = await prisma.topic.findUnique({
    where: { id },
    select: topicSelect,
  });
  return row && toTopic(row);
}

async function toNameConflict(
  cause: unknown,
  { nameVi, nameEn, nameKo }: TopicNames,
  ownId?: string,
): Promise<ConflictError> {
  const others = await prisma.topic.findMany({
    where: {
      OR: [{ nameVi }, { nameEn }, { nameKo }],
      ...(ownId !== undefined && { id: { not: ownId } }),
    },
    select: topicNamesSelect,
  });
  return new ConflictError("Another topic already has this name.", {
    fieldErrors: takenNameErrors({ nameVi, nameEn, nameKo }, others),
    cause,
  });
}

async function insertTopic(input: TopicInput): Promise<Topic> {
  try {
    const row = await prisma.topic.create({
      data: { ...input, quizSets: { create: { kind: QuizSetKind.RANDOM } } },
      select: topicSelect,
    });
    return toTopic(row);
  } catch (err) {
    if (hasPrismaCode(err, "P2002")) throw await toNameConflict(err, input);
    throw err;
  }
}

async function updateTopicRow(id: string, input: TopicInput): Promise<Topic> {
  try {
    const row = await prisma.topic.update({
      where: { id },
      data: input,
      select: topicSelect,
    });
    return toTopic(row);
  } catch (err) {
    if (hasPrismaCode(err, "P2002")) throw await toNameConflict(err, input, id);
    if (hasPrismaCode(err, "P2025"))
      throw new NotFoundError("Topic", id, { cause: err });
    throw err;
  }
}

async function deleteTopicRow(id: string): Promise<void> {
  try {
    await prisma.topic.delete({ where: { id }, select: { id: true } });
  } catch (err) {
    if (hasPrismaCode(err, "P2003")) throw topicNotEmpty(id, err);
    if (hasPrismaCode(err, "P2025"))
      throw new NotFoundError("Topic", id, { cause: err });
    throw err;
  }
}

function topicNotEmpty(id: string, cause?: unknown): BusinessRuleError {
  return new BusinessRuleError(`Topic ${id} still has questions.`, {
    reason: "TOPIC_NOT_EMPTY",
    cause,
  });
}

export function canManageTopics(actor: CurrentUser): boolean {
  return actor.role === UserRole.SUPER_ADMIN;
}

export function canDeleteTopic(
  topic: Pick<Topic, "isAll" | "questionCount">,
): boolean {
  return !topic.isAll && topic.questionCount === 0;
}

export function takenNameErrors(
  names: TopicNames,
  others: readonly TopicNames[],
): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of ["nameVi", "nameEn", "nameKo"] as const) {
    if (others.some((other) => other[field] === names[field]))
      errors[field] = [{ key: "taken" }];
  }
  return errors;
}

export async function listTopics(): Promise<Topic[]> {
  return findTopics();
}

export async function getTopic(id: string): Promise<Topic | null> {
  return findTopicById(id);
}

export async function createTopic(
  input: TopicInput,
  actor: CurrentUser,
): Promise<Topic> {
  if (!canManageTopics(actor)) throw new ForbiddenError();
  return insertTopic(input);
}

export async function updateTopic(
  id: string,
  input: TopicInput,
  actor: CurrentUser,
): Promise<Topic> {
  if (!canManageTopics(actor)) throw new ForbiddenError();
  return updateTopicRow(id, input);
}

export async function deleteTopic(
  id: string,
  actor: CurrentUser,
): Promise<void> {
  if (!canManageTopics(actor)) throw new ForbiddenError();
  const topic = await findTopicById(id);
  if (!topic) throw new NotFoundError("Topic", id);
  if (!canDeleteTopic(topic)) {
    throw topic.isAll
      ? new BusinessRuleError(`Topic ${id} covers all topics and must stay.`)
      : topicNotEmpty(id);
  }
  await deleteTopicRow(id);
}
