# Error-handling foundation files

Create any of these that do not exist yet, at exactly these paths, before writing code that depends on them. They are verified against this repo (Next.js 16.4, React 19.3, Prisma 7, Zod 4). If a file already exists, use it as it is and do not overwrite it.

`zod` must be a dependency (`pnpm add zod`; Zod 4). `server-only` needs no install: Next.js resolves it internally.

### `shared/types/api.ts`

```ts
/**
 * Wire contracts shared by server and client: error codes, REST envelopes, Server Action results.
 * Safe to import anywhere (no server-only code).
 */
export type ErrorCode =
  | "VALIDATION_ERROR" // 400: input failed the schema
  | "UNAUTHENTICATED" // 401: no valid session
  | "FORBIDDEN" // 403: signed in, not allowed
  | "NOT_FOUND" // 404
  | "CONFLICT" // 409: unique value taken, stale update, record still referenced
  | "BUSINESS_RULE" // 422: valid input that breaks a business rule
  | "INTERNAL_ERROR"; // 500: a bug; message is generic, details only in server logs

/** Field name → messages, as produced by Zod. */
export type FieldErrors = Partial<Record<string, string[]>>;

export type ApiError = {
  code: ErrorCode;
  message: string;
  fieldErrors?: FieldErrors;
};

/** Body of every non-2xx REST response. */
export type ApiErrorBody = { error: ApiError };

/** Body of a 200/201 response for one resource. */
export type ApiItem<T> = { data: T };

export type PageMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** Body of a 200 response for a paginated collection. */
export type ApiList<T> = { data: T[]; meta: PageMeta };

/** What a use case returns for a paginated query. Same shape as ApiList, so handlers return it as-is. */
export type Page<T> = ApiList<T>;

/** Return type of every Server Action. Expected failures are values, not exceptions. */
export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: ApiError };
```

### `core/errors.ts`

```ts
import type { ErrorCode, FieldErrors } from "@/shared/types/api";

/**
 * Expected, user-facing failures. Throw these from use cases (core/services Part 3).
 * The message is shown to the user, so say what happened and how to fix it.
 * Isomorphic: no server-only imports, so client code can use isAppError/codes too.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly fieldErrors?: FieldErrors;

  constructor(
    code: ErrorCode,
    message: string,
    options?: { fieldErrors?: FieldErrors; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });
    this.name = new.target.name;
    this.code = code;
    this.fieldErrors = options?.fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Some fields are invalid.", fieldErrors?: FieldErrors) {
    super("VALIDATION_ERROR", message, { fieldErrors });
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = "Please sign in to continue.") {
    super("UNAUTHENTICATED", message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to do this.") {
    super("FORBIDDEN", message);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string | number) {
    super(
      "NOT_FOUND",
      id === undefined
        ? `${resource} not found.`
        : `${resource} ${id} not found.`,
    );
  }
}

export class ConflictError extends AppError {
  constructor(message: string, fieldErrors?: FieldErrors) {
    super("CONFLICT", message, { fieldErrors });
  }
}

/** Valid input that breaks a business rule (e.g. "A published post cannot be deleted."). */
export class BusinessRuleError extends AppError {
  constructor(message: string) {
    super("BUSINESS_RULE", message);
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}
```

### `core/http/errors.ts`

```ts
import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/core/errors";
import type {
  ActionResult,
  ApiErrorBody,
  ErrorCode,
  FieldErrors,
} from "@/shared/types/api";

export const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  BUSINESS_RULE: 422,
  INTERNAL_ERROR: 500,
};

/**
 * Normalize anything that was thrown into an AppError.
 * Services should already throw AppErrors; this is the safety net for Zod and Prisma
 * errors that slipped through, and for bugs (which become a generic INTERNAL_ERROR).
 */
export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof z.ZodError) {
    return new ValidationError(
      "Some fields are invalid.",
      z.flattenError(err).fieldErrors as FieldErrors,
    );
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002")
      return new ConflictError("This value is already taken.");
    if (err.code === "P2025") return new NotFoundError("Record");
    if (err.code === "P2003")
      return new ConflictError("A related record is missing or still in use.");
  }
  return new AppError(
    "INTERNAL_ERROR",
    "Something went wrong. Please try again.",
    { cause: err },
  );
}

function logIfUnexpected(
  appError: AppError,
  original: unknown,
  context: string,
) {
  if (appError.code === "INTERNAL_ERROR") {
    // Full error only in server logs, never in the response.
    console.error(`[${context}]`, original);
  }
}

/** For Route Handlers: `catch (err) { return errorResponse(err) }`. */
export function errorResponse(err: unknown, context = "route"): Response {
  const appError = toAppError(err);
  logIfUnexpected(appError, err, context);
  const body: ApiErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.fieldErrors && { fieldErrors: appError.fieldErrors }),
    },
  };
  return Response.json(body, { status: STATUS_BY_CODE[appError.code] });
}

/**
 * For Server Actions: `catch (err) { return toActionFailure(err) }`.
 * Re-throws redirect()/notFound() so Next.js can handle them.
 */
export function toActionFailure(
  err: unknown,
  context = "action",
): Extract<ActionResult<never>, { ok: false }> {
  unstable_rethrow(err);
  const appError = toAppError(err);
  logIfUnexpected(appError, err, context);
  return {
    ok: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.fieldErrors && { fieldErrors: appError.fieldErrors }),
    },
  };
}
```
