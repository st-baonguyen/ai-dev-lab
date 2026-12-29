import { screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "@/app/[locale]/error";
import messages from "@/core/i18n/messages/vi.json";
import { renderUi } from "@/tests/support/render";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ErrorPage", () => {
  it("shows the code to report, but not the error's own message", () => {
    const error = Object.assign(new Error("secret detail"), {
      digest: "abc123",
    });
    renderUi(<ErrorPage error={error} retry={vi.fn()} />);

    const text = screen.getByRole("alert").textContent;
    expect(text).toContain("abc123");
    expect(document.body.textContent).not.toContain("secret detail");
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it.each([new Error("no digest"), "not an Error", undefined])(
    "shows no code for %j",
    (error) => {
      renderUi(<ErrorPage error={error} retry={vi.fn()} />);
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toContain(messages.ErrorPage.title);
      expect(alert.querySelector("code")).toBeNull();
    },
  );

  it("tries again on request", async () => {
    const retry = vi.fn();
    const { user } = renderUi(<ErrorPage error={new Error()} retry={retry} />);
    await user.click(
      screen.getByRole("button", { name: messages.ErrorPage.retry }),
    );
    expect(retry).toHaveBeenCalledOnce();
  });
});
