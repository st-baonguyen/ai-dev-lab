import "server-only";
import prisma from "@/core/db/prisma";
import { ForbiddenError } from "@/core/errors";
import { UserRole } from "@/generated/prisma/client";
import type { CurrentUser } from "@/shared/types/user";
import type { TestTimeLimitInput } from "@/shared/validators/settings";

const APP_SETTING_ID = 1;

async function findTestTimeLimit(): Promise<number | null> {
  const row = await prisma.appSetting.findUnique({
    where: { id: APP_SETTING_ID },
    select: { testTimeLimitMinutes: true },
  });
  return row?.testTimeLimitMinutes ?? null;
}

async function saveTestTimeLimit(
  testTimeLimitMinutes: number | null,
): Promise<void> {
  await prisma.appSetting.upsert({
    where: { id: APP_SETTING_ID },
    create: { id: APP_SETTING_ID, testTimeLimitMinutes },
    update: { testTimeLimitMinutes },
    select: { id: true },
  });
}

export function canManageSettings(actor: CurrentUser): boolean {
  return actor.role === UserRole.SUPER_ADMIN;
}

export async function getTestTimeLimit(): Promise<number | null> {
  return findTestTimeLimit();
}

export async function updateTestTimeLimit(
  { testTimeLimitMinutes }: TestTimeLimitInput,
  actor: CurrentUser,
): Promise<void> {
  if (!canManageSettings(actor)) throw new ForbiddenError();
  await saveTestTimeLimit(testTimeLimitMinutes);
}
