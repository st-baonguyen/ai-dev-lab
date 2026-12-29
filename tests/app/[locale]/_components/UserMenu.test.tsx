import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserMenu } from "@/app/[locale]/_components/UserMenu";
import { getCurrentUser } from "@/core/auth";
import messages from "@/core/i18n/messages/vi.json";
import { UserRole } from "@/generated/prisma/browser";
import { renderUi } from "@/tests/support/render";

vi.mock("@/core/auth", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/app/[locale]/login/actions", () => ({ signOut: vi.fn() }));
vi.mock("next-intl/server", () => import("@/tests/support/intl-server"));

const currentUser = vi.mocked(getCurrentUser);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("UserMenu", () => {
  it("offers a guest to sign in", async () => {
    currentUser.mockResolvedValue(null);
    renderUi(await UserMenu());

    const link = screen.getByRole("link", { name: messages.UserMenu.signIn });
    expect(link.getAttribute("href")).toBe("/vi/login");
  });

  it("shows a signed-in user their name and a way out", async () => {
    currentUser.mockResolvedValue({
      id: "1",
      name: "Alice",
      role: UserRole.USER,
    });
    renderUi(await UserMenu());

    expect(screen.getByText("Alice")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: messages.UserMenu.signOut }),
    ).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("gives a super admin a link to the admin area", async () => {
    currentUser.mockResolvedValue({
      id: "1",
      name: "Alice",
      role: UserRole.SUPER_ADMIN,
    });
    renderUi(await UserMenu());

    const link = screen.getByRole("link", { name: messages.UserMenu.admin });
    expect(link.getAttribute("href")).toBe("/vi/admin");
    expect(
      screen.getByRole("button", { name: messages.UserMenu.signOut }),
    ).toBeTruthy();
  });

  it("disappears instead of breaking the page when the lookup fails", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    currentUser.mockRejectedValue(new Error("database is down"));

    expect(await UserMenu()).toBeNull();
    expect(consoleError).toHaveBeenCalledOnce();
  });
});
