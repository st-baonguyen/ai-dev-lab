import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn, signOut } from "@/app/[locale]/login/actions";

const api = vi.hoisted(() => ({ signInSocial: vi.fn(), signOut: vi.fn() }));
vi.mock("@/core/auth", () => ({ getAuth: () => ({ api }) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

const GOOGLE_URL = "https://accounts.google.com/o/oauth2/v2/auth?state=1";

// redirect() throws an error whose digest is "NEXT_REDIRECT;<type>;<url>;<status>;".
const redirectTo = (url: string) => ({
  digest: expect.stringMatching(/^NEXT_REDIRECT;/) as string,
  url,
});
async function redirectOf(action: Promise<unknown>) {
  const error = await action.then(
    () => undefined,
    (err: unknown) => err as { digest?: string },
  );
  return { digest: error?.digest, url: error?.digest?.split(";")[2] };
}

beforeEach(() => {
  api.signInSocial.mockReset().mockResolvedValue({ url: GOOGLE_URL });
  api.signOut.mockReset().mockResolvedValue({ success: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("signIn", () => {
  it("sends the user to Google", async () => {
    expect(await redirectOf(signIn("vi"))).toEqual(redirectTo(GOOGLE_URL));
  });

  it.each([
    ["ko", "/ko", "/ko/login"],
    ["fr", "/vi", "/vi/login"],
    ["//evil.example", "/vi", "/vi/login"],
  ])(
    "for locale %s comes back to %s, or to %s after an error",
    async (locale, callbackURL, errorCallbackURL) => {
      await redirectOf(signIn(locale));
      expect(api.signInSocial.mock.lastCall?.[0].body).toEqual({
        provider: "google",
        callbackURL,
        errorCallbackURL,
      });
    },
  );

  it.each([
    [
      "Better Auth fails",
      () => api.signInSocial.mockRejectedValue(new Error()),
    ],
    [
      "there is no Google URL",
      () => api.signInSocial.mockResolvedValue({ url: undefined }),
    ],
  ])("returns an error as a value when %s", async (_, arrange) => {
    arrange();
    expect(await signIn("vi")).toMatchObject({
      ok: false,
      error: { code: "INTERNAL_ERROR" },
    });
  });
});

describe("signOut", () => {
  it.each([
    ["en", "/en"],
    ["fr", "/vi"],
  ])("for locale %s goes to %s", async (locale, home) => {
    expect(await redirectOf(signOut(locale))).toEqual(redirectTo(home));
    expect(api.signOut).toHaveBeenCalledOnce();
  });

  it("returns an error as a value and stays on the page", async () => {
    api.signOut.mockRejectedValue(new Error());
    expect(await signOut("vi")).toMatchObject({
      ok: false,
      error: { code: "INTERNAL_ERROR" },
    });
  });
});
