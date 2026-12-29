import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFoundPage from "@/app/[locale]/not-found";
import en from "@/core/i18n/messages/en.json";
import { renderUi } from "@/tests/support/render";

describe("NotFoundPage", () => {
  it("leads back to the home page in the same language", () => {
    renderUi(<NotFoundPage />, "en");
    const link = screen.getByRole("link", { name: en.NotFound.home });
    expect(link.getAttribute("href")).toBe("/en");
  });
});
