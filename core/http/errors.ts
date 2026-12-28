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
  ApiError,
  ApiErrorBody,
  ErrorCode,
} from "@/shared/types/api";
import { toFieldErrors } from "@/shared/utils/field-errors";

export const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  BUSINESS_RULE: 422,
  INTERNAL_ERROR: 500,
};

export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;
  if (err instanceof z.ZodError) {
    return new ValidationError(undefined, {
      fieldErrors: toFieldErrors(err),
      cause: err,
    });
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return new ConflictError("This value is already taken.", {
          cause: err,
        });
      case "P2003":
        return new ConflictError(
          "A related record is missing or still in use.",
          { cause: err },
        );
      case "P2025":
        return new NotFoundError("Record", undefined, { cause: err });
    }
  }
  return new AppError(
    "INTERNAL_ERROR",
    "Something went wrong. Please try again.",
    { cause: err },
  );
}

function toApiError(err: unknown, context: string): ApiError {
  const { code, reason, message, fieldErrors } = toAppError(err);
  if (code === "INTERNAL_ERROR") console.error(`[${context}]`, err);
  return { code, reason, message, ...(fieldErrors && { fieldErrors }) };
}

export function errorResponse(err: unknown, context = "route"): Response {
  unstable_rethrow(err);
  const error = toApiError(err, context);
  const body: ApiErrorBody = { error };
  return Response.json(body, { status: STATUS_BY_CODE[error.code] });
}

export function toActionFailure(
  err: unknown,
  context = "action",
): Extract<ActionResult<never>, { ok: false }> {
  unstable_rethrow(err);
  return { ok: false, error: toApiError(err, context) };
}
