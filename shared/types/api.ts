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
  | { ok: true; data: T }
  | { ok: false; error: ApiError };
