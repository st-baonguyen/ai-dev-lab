import { randomBytes } from "node:crypto";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { UserRole } from "@/generated/prisma/browser";

// Better Auth runs for real, with the settings of core/auth.ts. Only its edges are replaced: the
// database is Better Auth's own in-memory adapter, Google's token endpoint is a fake `fetch`.
type Row = Record<string, unknown>;

const world = vi.hoisted(() => ({
  headers: new Headers(),
  db: {} as Record<"user" | "session" | "account" | "verification", Row[]>,
}));

vi.mock("next/headers", () => ({
  headers: async () => world.headers,
  cookies: async () => ({ set: () => {} }),
}));
vi.mock("next-intl/server", () => ({ getLocale: async () => "vi" }));
vi.mock("@/core/db/prisma", () => {
  type Query = { where: { id: string }; select: Row };
  const find = (id: string) => world.db.user.find((row) => row.id === id);
  return {
    default: {
      user: {
        findUnique: async ({ where, select }: Query) => {
          const row = find(where.id);
          if (!row) return null;
          return Object.fromEntries(
            Object.keys(select).map((key) => [key, row[key]]),
          );
        },
      },
    },
  };
});
vi.mock("better-auth/adapters/prisma", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  type Options = Parameters<ReturnType<typeof memoryAdapter>>[0];
  return {
    // Postgres creates the ids in the app; memory has nobody to do that.
    prismaAdapter: () => (options: Options) =>
      memoryAdapter(world.db)({
        ...options,
        advanced: {
          ...options.advanced,
          database: { generateId: () => crypto.randomUUID() },
        },
      }),
  };
});

const ORIGIN = "http://localhost:3000";
const DEV_ACTOR = {
  id: "00000000-0000-7000-8000-000000000001",
  name: "Dev actor",
  role: UserRole.USER,
};

const jwtPart = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

function googleTokens() {
  const claims = {
    iss: "https://accounts.google.com",
    aud: "client-id",
    sub: "google-1",
    exp: Math.floor(Date.now() / 1000) + 3600,
    email: "alice@example.com",
    email_verified: true,
    name: "Alice",
  };
  return {
    access_token: randomBytes(8).toString("hex"),
    refresh_token: randomBytes(8).toString("hex"),
    id_token: `${jwtPart({ alg: "none" })}.${jwtPart(claims)}.signature`,
    expires_in: 3600,
    token_type: "Bearer",
  };
}

const toCookieHeader = (headers: Headers) =>
  headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

// core/auth.ts keeps one instance, so every test loads it again.
const loadAuth = () => import("@/core/auth");

async function returnFromGoogle(query: Record<string, string>) {
  const { getAuth } = await loadAuth();
  const { headers, response } = await getAuth().api.signInSocial({
    headers: new Headers(),
    body: {
      provider: "google",
      callbackURL: "/vi",
      errorCallbackURL: "/vi/login",
    },
    returnHeaders: true,
  });
  const state = new URL(response.url ?? "").searchParams.get("state") ?? "";
  const params = new URLSearchParams({ ...query, state });
  return getAuth().handler(
    new Request(`${ORIGIN}/api/auth/callback/google?${params}`, {
      headers: { cookie: toCookieHeader(headers) },
    }),
  );
}

async function signIn() {
  const response = await returnFromGoogle({ code: "code" });
  world.headers = new Headers({ cookie: toCookieHeader(response.headers) });
  return response;
}

const originalConsoleError = console.error;

// Loading Better Auth for the first time takes seconds on a busy machine. Do it here, so that it
// does not count towards the time limit of the first test.
beforeAll(async () => {
  await loadAuth();
}, 60_000);

beforeEach(() => {
  vi.resetModules();
  world.headers = new Headers();
  world.db = { user: [], session: [], account: [], verification: [] };
  vi.stubEnv("GOOGLE_CLIENT_ID", "client-id");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "client-secret");
  vi.stubEnv("BETTER_AUTH_SECRET", randomBytes(32).toString("hex"));
  vi.stubEnv("BETTER_AUTH_URL", ORIGIN);
  vi.stubEnv("DEV_ACTOR_ID", undefined);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(googleTokens())),
  );
  // Better Auth warns that memory makes no ids, which the adapter above solves. Show the rest.
  vi.spyOn(console, "error").mockImplementation((...args) => {
    if (!String(args[0]).includes("Misconfiguration detected"))
      originalConsoleError(...args);
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Google sign-in", () => {
  it("creates the user and a 30-day session, then returns to the app", async () => {
    const response = await signIn();

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/vi");
    expect(world.db.user).toMatchObject([
      { name: "Alice", email: "alice@example.com" },
    ]);
    expect(world.db.session).toHaveLength(1);
    const sessionCookie = response.headers
      .getSetCookie()
      .find((cookie) => cookie.includes("session_token="));
    expect(sessionCookie).toContain("Max-Age=2592000");
    expect(sessionCookie).toContain("HttpOnly");
  });

  it("never stores Google's tokens, also not on a later sign-in", async () => {
    await signIn();
    await signIn();

    expect(world.db.session).toHaveLength(2);
    expect(world.db.account).toHaveLength(1);
    expect(world.db.account[0]).toMatchObject({
      accountId: "google-1",
      accessToken: null,
      refreshToken: null,
      idToken: null,
    });
  });

  it("sends a user who cancelled back to the sign-in page", async () => {
    const response = await returnFromGoogle({ error: "access_denied" });

    const location = new URL(response.headers.get("location") ?? "", ORIGIN);
    expect(location.pathname).toBe("/vi/login");
    expect(location.searchParams.get("error")).toBe("access_denied");
    expect(world.db.user).toHaveLength(0);
  });

  it("names the environment variables that are missing or invalid", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", undefined);
    vi.stubEnv("BETTER_AUTH_SECRET", "short");
    const { getAuth } = await loadAuth();

    expect(() => getAuth()).toThrow(/GOOGLE_CLIENT_ID, BETTER_AUTH_SECRET\.$/);
  });
});

const currentUser = async () => (await loadAuth()).getCurrentUser();

describe("role", () => {
  it("is USER for a new user", async () => {
    await signIn();
    expect(await currentUser()).toMatchObject({ role: UserRole.USER });
  });

  it("follows the database during a session", async () => {
    await signIn();
    world.db.user[0].role = UserRole.SUPER_ADMIN;
    expect(await currentUser()).toMatchObject({ role: UserRole.SUPER_ADMIN });

    world.db.user[0].role = UserRole.USER;
    expect(await currentUser()).toMatchObject({ role: UserRole.USER });
  });

  it("is not reset by the next sign-in", async () => {
    await signIn();
    world.db.user[0].role = UserRole.SUPER_ADMIN;
    await signIn();

    expect(world.db.user).toHaveLength(1);
    expect(await currentUser()).toMatchObject({ role: UserRole.SUPER_ADMIN });
  });

  it("cannot be changed by the user through Better Auth", async () => {
    await signIn();
    const { getAuth } = await loadAuth();
    const response = await getAuth().handler(
      new Request(`${ORIGIN}/api/auth/update-user`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: ORIGIN,
          cookie: world.headers.get("cookie") ?? "",
        },
        body: JSON.stringify({ name: "Alice", role: UserRole.SUPER_ADMIN }),
      }),
    );
    expect(response.status).toBe(400);
    expect(await currentUser()).toMatchObject({ role: UserRole.USER });
  });
});

describe("requireSuperAdmin", () => {
  const requireSuperAdmin = async () => (await loadAuth()).requireSuperAdmin();

  it("returns the super admin", async () => {
    await signIn();
    world.db.user[0].role = UserRole.SUPER_ADMIN;
    expect(await requireSuperAdmin()).toEqual({
      id: world.db.user[0].id,
      name: "Alice",
      role: UserRole.SUPER_ADMIN,
    });
  });

  it("sends a guest to the sign-in page in their language", async () => {
    await expect(requireSuperAdmin()).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;[a-z]+;\/vi\/login;/),
    });
  });

  it("shows any other user the not-found page", async () => {
    await signIn();
    await expect(requireSuperAdmin()).rejects.toMatchObject({
      digest: "NEXT_HTTP_ERROR_FALLBACK;404",
    });
  });
});

describe("getCurrentUser", () => {
  it("returns only the id, name and role of the signed-in user", async () => {
    await signIn();
    expect(await currentUser()).toEqual({
      id: world.db.user[0].id,
      name: "Alice",
      role: UserRole.USER,
    });
  });

  it("is null without a cookie, even when sign-in is not configured", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", undefined);
    expect(await currentUser()).toBeNull();
  });

  it("is null for a cookie with a forged signature", async () => {
    await signIn();
    const token = String(world.db.session[0].token);
    world.headers = new Headers({
      cookie: `better-auth.session_token=${token}.${"A".repeat(43)}%3D`,
    });
    expect(await currentUser()).toBeNull();
  });

  it("is null once the session has expired", async () => {
    await signIn();
    world.db.session[0].expiresAt = new Date(Date.now() - 1000);
    expect(await currentUser()).toBeNull();
  });

  it("prefers DEV_ACTOR_ID to a real session outside production", async () => {
    await signIn();
    vi.stubEnv("DEV_ACTOR_ID", DEV_ACTOR.id);
    world.db.user.push({ ...DEV_ACTOR, email: "dev@example.com" });
    expect(await currentUser()).toEqual(DEV_ACTOR);
  });

  it("ignores DEV_ACTOR_ID in production", async () => {
    await signIn();
    vi.stubEnv("DEV_ACTOR_ID", DEV_ACTOR.id);
    vi.stubEnv("NODE_ENV", "production");
    world.db.user.push({ ...DEV_ACTOR, email: "dev@example.com" });
    expect(await currentUser()).toMatchObject({ name: "Alice" });
  });
});
