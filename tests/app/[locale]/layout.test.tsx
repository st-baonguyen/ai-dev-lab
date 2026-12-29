import { describe, expect, it, vi } from "vitest";
import { generateMetadata, generateStaticParams } from "@/app/[locale]/layout";
import messages from "@/core/i18n/messages/vi.json";

// Only what Next.js calls before it renders. The layout itself needs the server version of
// NextIntlClientProvider, so `pnpm build` is what checks it.
vi.mock("next/font/google", () => ({
  Noto_Sans_KR: () => ({ variable: "font" }),
}));
vi.mock("next-intl/server", () => import("@/tests/support/intl-server"));
vi.mock("@/app/[locale]/_components/AppHeader", () => ({
  AppHeader: () => null,
}));

describe("RootLayout", () => {
  it("is built for every language", () => {
    expect(generateStaticParams()).toEqual([
      { locale: "vi" },
      { locale: "en" },
      { locale: "ko" },
    ]);
  });

  it("puts the app's name after the title of each page", async () => {
    expect(await generateMetadata()).toEqual({
      title: {
        default: messages.App.name,
        template: `%s | ${messages.App.name}`,
      },
      description: messages.App.description,
    });
  });
});
