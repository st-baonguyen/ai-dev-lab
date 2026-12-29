import type { UserRole } from "@/generated/prisma/browser";

export type CurrentUser = { id: string; name: string; role: UserRole };
