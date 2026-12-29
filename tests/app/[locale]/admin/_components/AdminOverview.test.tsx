import { screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { AdminOverview } from "@/app/[locale]/admin/_components/AdminOverview";
import { requireSuperAdmin } from "@/core/auth";
import messages from "@/core/i18n/messages/vi.json";
import { UserRole } from "@/generated/prisma/browser";
import { renderUi } from "@/tests/support/render";

vi.mock("@/core/auth", () => ({ requireSuperAdmin: vi.fn() }));
vi.mock("next-intl/server", () => import("@/tests/support/intl-server"));

const guard = vi.mocked(requireSuperAdmin);

describe("AdminOverview", () => {
  it("shows a super admin what the area is for", async () => {
    guard.mockResolvedValue({
      id: "1",
      name: "Alice",
      role: UserRole.SUPER_ADMIN,
    });
    renderUi(await AdminOverview());

    expect(
      screen.getByRole("heading", { level: 1, name: messages.Admin.title }),
    ).toBeTruthy();
    expect(screen.getByText(messages.Admin.description)).toBeTruthy();
  });

  it("renders nothing for anyone the guard turns away", async () => {
    guard.mockImplementation(async () => notFound());

    await expect(AdminOverview()).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });
});
