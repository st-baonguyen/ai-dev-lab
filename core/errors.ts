import type { ErrorCode, ErrorReason, FieldErrors } from "@/shared/types/api";

export type AppErrorOptions = {
  reason?: ErrorReason;
  fieldErrors?: FieldErrors;
  cause?: unknown;
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly reason: ErrorReason;
  readonly fieldErrors?: FieldErrors;

  constructor(code: ErrorCode, message: string, options?: AppErrorOptions) {
    super(message, { cause: options?.cause });
    this.name = new.target.name;
    this.code = code;
    this.reason = options?.reason ?? code;
    this.fieldErrors = options?.fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Some fields are invalid.", options?: AppErrorOptions) {
    super("VALIDATION_ERROR", message, options);
  }
}

export class UnauthenticatedError extends AppError {
  constructor(
    message = "Please sign in to continue.",
    options?: AppErrorOptions,
  ) {
    super("UNAUTHENTICATED", message, options);
  }
}

export class ForbiddenError extends AppError {
  constructor(
    message = "You do not have permission to do this.",
    options?: AppErrorOptions,
  ) {
    super("FORBIDDEN", message, options);
  }
}

export class NotFoundError extends AppError {
  constructor(
    resource: string,
    id?: string | number,
    options?: AppErrorOptions,
  ) {
    super(
      "NOT_FOUND",
      id === undefined
        ? `${resource} not found.`
        : `${resource} ${id} not found.`,
      options,
    );
  }
}

export class ConflictError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super("CONFLICT", message, options);
  }
}

export class BusinessRuleError extends AppError {
  constructor(message: string, options?: AppErrorOptions) {
    super("BUSINESS_RULE", message, options);
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}
