export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'BAD_REQUEST'
  | 'INTERNAL_ERROR'
  | 'ACCOUNT_LOCKED';

export interface ErrorDetail {
  field?: string;
  message: string;
  [k: string]: unknown;
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly details?: ErrorDetail[];
  override readonly cause?: unknown;
  override readonly name = 'AppError';

  constructor(code: ErrorCode, message: string, status: number, opts: { details?: ErrorDetail[]; cause?: unknown } = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = opts.details;
    this.cause = opts.cause;
  }

  static badRequest(message = 'Bad request', details?: ErrorDetail[])         { return new AppError('BAD_REQUEST', message, 400, { details }); }
  static validation(message = 'Validation failed', details?: ErrorDetail[])    { return new AppError('VALIDATION_FAILED', message, 422, { details }); }
  static unauthorized(message = 'Unauthorized')                                { return new AppError('UNAUTHORIZED', message, 401); }
  static forbidden(message = 'Forbidden')                                      { return new AppError('FORBIDDEN', message, 403); }
  static notFound(message = 'Not found')                                       { return new AppError('NOT_FOUND', message, 404); }
  static conflict(message = 'Conflict')                                        { return new AppError('CONFLICT', message, 409); }
  static rateLimited(message = 'Too many requests')                            { return new AppError('RATE_LIMITED', message, 429); }
  static locked(message = 'Account locked')                                    { return new AppError('ACCOUNT_LOCKED', message, 423); }
  static internal(message = 'Internal error', cause?: unknown)                 { return new AppError('INTERNAL_ERROR', message, 500, { cause }); }
}
