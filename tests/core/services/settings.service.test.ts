import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  canManageSettings,
  getTestTimeLimit,
  updateTestTimeLimit,
} from "@/core/services/settings.service";
import { UserRole } from "@/generated/prisma/client";

const store = vi.hoisted(() => ({
  row: null as { testTimeLimitMinutes: number | null } | null,
}));
vi.mock("@/core/db/prisma", () => ({
  default: {
    appSetting: {
      findUnique: async () => store.row,
      upsert: async ({ update }: { update: NonNullable<typeof store.row> }) => {
        store.row = update;
      },
    },
  },
}));

const admin = { id: "1", name: "Admin", role: UserRole.SUPER_ADMIN };
const user = { id: "2", name: "Alice", role: UserRole.USER };

beforeEach(() => {
  store.row = null;
});

describe("the Test time limit", () => {
  it("is off until someone sets it", async () => {
    expect(await getTestTimeLimit()).toBeNull();
  });

  it("can be set and removed by a super admin", async () => {
    expect(canManageSettings(admin)).toBe(true);

    await updateTestTimeLimit({ testTimeLimitMinutes: 30 }, admin);
    expect(await getTestTimeLimit()).toBe(30);

    await updateTestTimeLimit({ testTimeLimitMinutes: null }, admin);
    expect(await getTestTimeLimit()).toBeNull();
  });

  it("cannot be changed by anyone else", async () => {
    expect(canManageSettings(user)).toBe(false);

    await expect(
      updateTestTimeLimit({ testTimeLimitMinutes: 30 }, user),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await getTestTimeLimit()).toBeNull();
  });
});
