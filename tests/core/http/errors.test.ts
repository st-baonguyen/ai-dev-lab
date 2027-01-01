import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTranslator } from 'next-intl';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import {
  AppError,
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthenticatedError,
  ValidationError,
} from '@/core/errors';
import en from '@/core/i18n/messages/en.json';
import ko from '@/core/i18n/messages/ko.json';
import viMessages from '@/core/i18n/messages/vi.json';
import { Prisma } from '@/generated/prisma/client';
import type {
  ErrorReason,
  FieldError,
  FieldErrorKey,
} from '@/shared/types/api';
import { errorResponse, toActionFailure, toAppError } from '@/core/http/errors';

const consoleError = vi.spyOn(console, 'error');
beforeEach(() => {
  consoleError.mockImplementation(() => {});
});
afterEach(() => {
  consoleError.mockReset();
});

function prismaError(code: string): Error {
  return new Prisma.PrismaClientKnownRequestError('secret column', {
    code,
    clientVersion: '7',
  });
}

describe('errorResponse', () => {
  it.each([
    { error: new ValidationError(), status: 400 },
    { error: new UnauthenticatedError(), status: 401 },
    { error: new ForbiddenError(), status: 403 },
    { error: new NotFoundError('Topic', 1), status: 404 },
    { error: new ConflictError('Taken.'), status: 409 },
    { error: new BusinessRuleError('Not allowed.'), status: 422 },
    { error: new AppError('INTERNAL_ERROR', 'Broken.'), status: 500 },
  ])('answers $error.code with status $status', async ({ error, status }) => {
    const response = errorResponse(error);

    expect(response.status).toBe(status);
    expect(await response.json()).toMatchObject({
      error: { code: error.code, reason: error.code },
    });
  });

  it('answers a ZodError with 400 and the limits from the schema', async () => {
    const { error } = z
      .object({ name: z.string().max(3) })
      .safeParse({ name: 'long' });
    const response = errorResponse(error);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        fieldErrors: { name: [{ key: 'tooLong', params: { max: 3 } }] },
      },
    });
  });

  it('hides an unknown error from the client and logs it', async () => {
    const bug = new Error('password=hunter2');
    const response = errorResponse(bug, 'GET /api/topics');

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('hunter2');
    expect(consoleError).toHaveBeenCalledWith('[GET /api/topics]', bug);
  });

  it('does not log an expected error', () => {
    errorResponse(new NotFoundError('Topic'));

    expect(consoleError).not.toHaveBeenCalled();
  });

  it('lets notFound() through', () => {
    expect(() => {
      try {
        notFound();
      } catch (err) {
        errorResponse(err);
      }
    }).toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});

describe('toActionFailure', () => {
  it('returns the error as a value', () => {
    const fieldErrors = { slug: [{ key: 'invalid' as const }] };

    expect(
      toActionFailure(new ConflictError('Taken.', { fieldErrors })),
    ).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT', reason: 'CONFLICT', fieldErrors },
    });
  });

  it('hides an unknown error from the client and logs it', () => {
    const failure = toActionFailure(new Error('password=hunter2'), 'save');

    expect(failure.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(failure)).not.toContain('hunter2');
    expect(consoleError).toHaveBeenCalledOnce();
  });

  it('lets redirect() through', () => {
    expect(() => {
      try {
        redirect('/vi');
      } catch (err) {
        toActionFailure(err);
      }
    }).toThrow('NEXT_REDIRECT');
  });
});

describe('toAppError', () => {
  it.each([
    ['P2002', 'CONFLICT'],
    ['P2003', 'CONFLICT'],
    ['P2025', 'NOT_FOUND'],
    ['P2024', 'INTERNAL_ERROR'],
  ])("turns Prisma's %s into %s", (prismaCode, code) => {
    const appError = toAppError(prismaError(prismaCode));

    expect(appError.code).toBe(code);
    expect(appError.message).not.toContain('secret');
  });

  it('keeps the reason of an AppError', () => {
    const error = new BusinessRuleError('No.', { reason: 'FORBIDDEN' });

    expect(toAppError(error).reason).toBe('FORBIDDEN');
  });
});

const REASONS = Object.keys({
  VALIDATION_ERROR: true,
  UNAUTHENTICATED: true,
  FORBIDDEN: true,
  NOT_FOUND: true,
  CONFLICT: true,
  BUSINESS_RULE: true,
  INTERNAL_ERROR: true,
  TOPIC_NOT_EMPTY: true,
  QUESTION_ANSWERS_LOCKED: true,
} satisfies Record<ErrorReason, true>) as ErrorReason[];

const PARAMS = {
  required: undefined,
  invalid: undefined,
  notANumber: undefined,
  notAnInteger: undefined,
  tooShort: { min: 7 },
  tooLong: { max: 7 },
  wrongLength: { length: 7 },
  numberTooSmall: { min: 7 },
  numberTooBig: { max: 7 },
  tooFewItems: { min: 7 },
  tooManyItems: { max: 7 },
  wrongItemCount: { count: 7 },
  taken: undefined,
  duplicate: undefined,
} satisfies Record<FieldErrorKey, FieldError['params']>;

describe.each([
  ['vi', viMessages],
  ['en', en],
  ['ko', ko],
] as const)('%s texts', (locale, messages) => {
  const t = createTranslator({
    locale,
    messages,
    onError: (error) => {
      throw error;
    },
  });

  it.each(REASONS)('has a text for %s', (reason) => {
    expect(t(`Errors.${reason}`)).not.toBe('');
  });

  it.each(Object.entries(PARAMS))('fills in the limit of %s', (key, params) => {
    const text = t(`Validation.${key as FieldErrorKey}`, params);

    expect(text).not.toBe('');
    if (params) expect(text).toContain('7');
  });
});
