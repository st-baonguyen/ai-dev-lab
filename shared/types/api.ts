export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BUSINESS_RULE'
  | 'INTERNAL_ERROR';

export type ErrorReason =
  ErrorCode | 'TOPIC_NOT_EMPTY' | 'QUESTION_ANSWERS_LOCKED';

export type FieldErrorKey =
  | 'required'
  | 'invalid'
  | 'notANumber'
  | 'notAnInteger'
  | 'tooShort'
  | 'tooLong'
  | 'wrongLength'
  | 'numberTooSmall'
  | 'numberTooBig'
  | 'tooFewItems'
  | 'tooManyItems'
  | 'wrongItemCount'
  | 'taken'
  | 'duplicate';

export type FieldError = {
  key: FieldErrorKey;
  params?: Record<string, number>;
};

export type FieldErrors = Partial<Record<string, FieldError[]>>;

export type ApiError = {
  code: ErrorCode;
  reason: ErrorReason;
  message: string;
  fieldErrors?: FieldErrors;
};

export type ApiErrorBody = { error: ApiError };

export type ApiItem<T> = { data: T };

export type PageMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ApiList<T> = { data: T[]; meta: PageMeta };

export type Page<T> = ApiList<T>;

export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: ApiError };
