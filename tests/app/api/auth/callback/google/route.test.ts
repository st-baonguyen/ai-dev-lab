import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/auth/callback/google/route";

const handler = vi.hoisted(() => vi.fn<(req: Request) => Promise<Response>>());
vi.mock("@/core/auth", () => ({ getAuth: () => ({ handler }) }));
// connection() only works while Next.js handles a request.
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

const request = new Request(
  "http://localhost:3000/api/auth/callback/google?code=code",
);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/auth/callback/google", () => {
  it("answers with Better Auth's own response", async () => {
    const response = new Response(null, {
      status: 302,
      headers: { location: "/vi" },
    });
    handler.mockResolvedValue(response);

    expect(await GET(request)).toBe(response);
    expect(handler).toHaveBeenCalledWith(request);
  });

  it("hides an unexpected error behind a 500", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    handler.mockRejectedValue(new Error("secret detail"));

    const response = await GET(request);
    const body = await response.text();
    expect(response.status).toBe(500);
    expect(JSON.parse(body)).toMatchObject({
      error: { code: "INTERNAL_ERROR" },
    });
    expect(body).not.toContain("secret detail");
    expect(consoleError).toHaveBeenCalledOnce();
  });
});
