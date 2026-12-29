import "server-only";
import { z } from "zod";
import prisma from "@/core/db/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentUser } from "@/shared/types/user";

const currentUserSelect = {
  id: true,
  name: true,
  role: true,
} satisfies Prisma.UserSelect;

async function findUserById(id: string): Promise<CurrentUser | null> {
  return prisma.user.findUnique({ where: { id }, select: currentUserSelect });
}

export function resolveDevActorId(
  nodeEnv: string | undefined,
  value: string | undefined,
): string | null {
  if (nodeEnv === "production") return null;
  const parsed = z.uuid().safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function getUser(id: string): Promise<CurrentUser | null> {
  return findUserById(id);
}
