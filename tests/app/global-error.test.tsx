import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GlobalError from "@/app/global-error";

// Also silences React, which reports the page's own <html> inside the test's <div>.
beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("GlobalError", () => {
  it("works without any provider, logs the error and hides its message", () => {
    const error = new Error("secret detail");
    render(<GlobalError error={error} retry={vi.fn()} />);

    const text = screen.getByRole("alert").textContent;
    expect(text).toContain("Vui lòng thử lại.");
    expect(text).toContain("Please try again.");
    expect(text).toContain("다시 시도해 주세요.");
    expect(document.body.textContent).not.toContain("secret detail");
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it("tries again on request", async () => {
    const retry = vi.fn();
    render(<GlobalError error={new Error()} retry={retry} />);
    await userEvent.setup().click(screen.getByRole("button"));
    expect(retry).toHaveBeenCalledOnce();
  });
});
