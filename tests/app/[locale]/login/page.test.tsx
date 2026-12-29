import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LoginPage, { generateMetadata } from "@/app/[locale]/login/page";
import messages from "@/core/i18n/messages/vi.json";
import { renderUi } from "@/tests/support/render";

vi.mock("@/app/[locale]/login/actions", () => ({ signIn: vi.fn() }));
vi.mock("next-intl/server", () => import("@/tests/support/intl-server"));

const renderPage = (query: Record<string, string>) =>
  act(async () =>
    renderUi(
      <LoginPage
        params={Promise.resolve({ locale: "vi" })}
        searchParams={Promise.resolve(query)}
      />,
    ),
  );

describe("LoginPage", () => {
  it("has a translated title", async () => {
    expect(await generateMetadata()).toEqual({ title: messages.Login.title });
  });

  it("offers Google sign-in without an error", async () => {
    await renderPage({});
    expect(
      screen.getByRole("button", { name: messages.Login.google }),
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    ["access_denied", messages.Login.cancelled],
    ["state_mismatch", messages.Login.failed],
  ])("explains the error %s", async (error, text) => {
    await renderPage({ error });
    expect((await screen.findByRole("alert")).textContent).toBe(text);
  });
});
