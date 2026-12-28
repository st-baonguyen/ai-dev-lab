# REST foundation files

Create any of these that do not exist yet, at exactly these paths. Also create the error files from `.claude/skills/errors/references/templates.md` (`shared/types/api.ts`, `core/errors.ts`, `core/http/errors.ts`): the handlers below import them. If a file already exists, use it as it is.

`core/auth.ts` is in "Authentication" in the skill.

### `core/http/route.ts`

```ts
import "server-only";
import type { z } from "zod";
import { ValidationError } from "@/core/errors";

/** Parse a JSON body with a Zod schema. Malformed JSON and schema failures both become 400. */
export async function parseJsonBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
  return schema.parse(raw); // ZodError → 400 via errorResponse
}

/** Parse URL search params with a Zod schema (use z.coerce for numbers/booleans). */
export function parseSearchParams<S extends z.ZodType>(
  request: Request,
  schema: S,
): z.output<S> {
  return schema.parse(Object.fromEntries(new URL(request.url).searchParams));
}

/** 200 with `{ data }`. */
export function ok<T>(data: T): Response {
  return Response.json({ data });
}

/** 201 with `{ data }` and a Location header pointing at the new resource. */
export function created<T>(data: T, location: string): Response {
  return Response.json(
    { data },
    { status: 201, headers: { Location: location } },
  );
}

/** 204, no body. */
export function noContent(): Response {
  return new Response(null, { status: 204 });
}
```

### `shared/validators/common.ts`

```ts
import { z } from "zod";

/** Largest value of a Postgres `int4` column (Prisma `Int`). */
export const MAX_INT4 = 2_147_483_647;

/**
 * Path id like `/api/posts/42`. The upper bound matters: without it
 * `/api/posts/99999999999` reaches Postgres and fails as a 500 instead of a 400.
 */
export const idSchema = z.coerce
  .number({ message: "Id must be a number." })
  .int()
  .positive("Id must be a positive integer.")
  .max(MAX_INT4, "Id is out of range.");

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type Pagination = z.infer<typeof paginationSchema>;
```

### `shared/utils/pagination.ts`

```ts
import type { PageMeta } from "@/shared/types/api";

export function toSkipTake({
  page,
  pageSize,
}: {
  page: number;
  pageSize: number;
}) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function toPageMeta(
  total: number,
  page: number,
  pageSize: number,
): PageMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
```

### `core/constants/cache-tags.ts`

```ts
/**
 * Every tag here must be set by a cacheTag() call in core/cache/ AND invalidated
 * by the writes that change it. A tag nobody sets makes updateTag() a no-op.
 */
export const CACHE_TAGS = {
  posts: "posts",
} as const;
```

### `core/cache/post.ts`

Cached readers: a `'use cache'` wrapper around a use case, for **public data only**. Nothing inside may depend on the current user, cookies or headers, because the result is shared by everyone. User-specific reads (admin tables, "my posts") stay uncached and are called straight from the page inside `<Suspense>`.

```ts
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/core/constants/cache-tags";
import { listPublishedPosts } from "@/core/services/post.service";
import type { ListPostsQuery } from "@/shared/validators/post";

/**
 * Public post list. Invalidated by updateTag/revalidateTag(CACHE_TAGS.posts) after any post write.
 * Callers must reach this after a runtime API (await connection(), searchParams, request.url):
 * otherwise it is prerendered at build time, and the Docker build has no database.
 */
export async function listPublishedPostsCached(query: ListPostsQuery) {
  "use cache";
  cacheTag(CACHE_TAGS.posts);
  cacheLife("hours");
  return listPublishedPosts(query);
}
```

### `core/api-client/http.ts`

```ts
import type {
  ApiErrorBody,
  ErrorCode,
  ErrorReason,
  FieldErrors,
} from "@/shared/types/api";

/**
 * Thrown by apiFetch for any non-2xx response; carries the server's error envelope.
 * The UI shows the translated text for `reason`, never `message`.
 */
export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    readonly reason: ErrorReason,
    message: string,
    readonly fieldErrors?: FieldErrors,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as { error: unknown }).error === "object"
  );
}

/**
 * The only place client code calls our REST API.
 * Returns the parsed body; 204 returns undefined. Network failures become a friendly error.
 */
export async function apiFetch<T>(
  path: `/api/${string}`,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...init.headers,
      },
    });
  } catch {
    throw new ApiClientError(
      0,
      "INTERNAL_ERROR",
      "INTERNAL_ERROR",
      "Cannot reach the server. Check your connection and retry.",
    );
  }
  if (res.status === 204) return undefined as T;
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    if (isApiErrorBody(body)) {
      throw new ApiClientError(
        res.status,
        body.error.code,
        body.error.reason,
        body.error.message,
        body.error.fieldErrors,
      );
    }
    throw new ApiClientError(
      res.status,
      "INTERNAL_ERROR",
      "INTERNAL_ERROR",
      "Something went wrong. Please try again.",
    );
  }
  return body as T;
}
```
