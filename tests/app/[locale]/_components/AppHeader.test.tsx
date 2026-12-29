import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppHeader } from "@/app/[locale]/_components/AppHeader";
import en from "@/core/i18n/messages/en.json";
import { renderUi } from "@/tests/support/render";

vi.mock("@/app/[locale]/_components/LocaleSwitcher", () => ({
  LocaleSwitcher: () => <p>Languages</p>,
}));
// Never ready, like a slow session lookup.
vi.mock("@/app/[locale]/_components/UserMenu", async () => {
  const { use } = await import("react");
  const pending = new Promise<never>(() => {});
  return { UserMenu: () => use(pending) };
});

describe("AppHeader", () => {
  it("is usable while the user is still being looked up", () => {
    renderUi(<AppHeader />, "en");
    const home = screen.getByRole("link", { name: en.App.name });
    expect(home.getAttribute("href")).toBe("/en");
    expect(screen.getByText("Languages")).toBeTruthy();
  });
});
