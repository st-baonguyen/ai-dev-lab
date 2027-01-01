import type { z } from 'zod';
import type { FieldError, FieldErrors } from '@/shared/types/api';

const INVALID: FieldError = { key: 'invalid' };

export function toFieldError(
  issue: z.core.$ZodIssue | z.core.$ZodRawIssue,
): FieldError {
  switch (issue.code) {
    case 'invalid_type':
      if (issue.expected === 'string') return { key: 'required' };
      if (issue.expected === 'number') return { key: 'notANumber' };
      if (issue.expected === 'int') return { key: 'notAnInteger' };
      return INVALID;
    case 'too_small':
      return limitError(issue.origin, 'min', issue.minimum, issue);
    case 'too_big':
      return limitError(issue.origin, 'max', issue.maximum, issue);
    case 'custom':
      return issue.params?.key === 'duplicate' ? { key: 'duplicate' } : INVALID;
    default:
      return INVALID;
  }
}

function limitError(
  origin: string,
  side: 'min' | 'max',
  limit: number | bigint,
  { inclusive, exact }: { inclusive?: boolean; exact?: boolean },
): FieldError {
  if (typeof limit !== 'number' || inclusive === false) return INVALID;
  const isMin = side === 'min';

  switch (origin) {
    case 'string':
      if (exact) return { key: 'wrongLength', params: { length: limit } };
      if (isMin && limit === 1) return { key: 'required' };
      return isMin
        ? { key: 'tooShort', params: { min: limit } }
        : { key: 'tooLong', params: { max: limit } };
    case 'number':
    case 'int':
      return isMin
        ? { key: 'numberTooSmall', params: { min: limit } }
        : { key: 'numberTooBig', params: { max: limit } };
    case 'array':
      if (exact) return { key: 'wrongItemCount', params: { count: limit } };
      return isMin
        ? { key: 'tooFewItems', params: { min: limit } }
        : { key: 'tooManyItems', params: { max: limit } };
    default:
      return INVALID;
  }
}

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const byPath = new Map<string, FieldError[]>();
  for (const issue of error.issues) {
    const path = issue.path.map(String).join('.') || 'root';
    byPath.set(path, [...(byPath.get(path) ?? []), toFieldError(issue)]);
  }
  return Object.fromEntries(byPath);
}
