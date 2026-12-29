import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/[locale]/page";
import en from "@/core/i18n/messages/en.json";
import ko from "@/core/i18n/messages/ko.json";
import { renderUi } from "@/tests/support/render";

describe("HomePage", () => {
  it.each([
    ["en", en.Home],
    ["ko", ko.Home],
  ] as const)("introduces the app in %s", (locale, texts) => {
    renderUi(<HomePage />, locale);
    expect(screen.getByRole("heading", { name: texts.title })).toBeTruthy();
    expect(screen.getByText(texts.intro)).toBeTruthy();
  });
});
