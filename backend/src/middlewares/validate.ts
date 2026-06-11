import type { RequestHandler } from 'express';
import { ValidationError, type AnyObject, type Schema } from 'yup';
import { AppError, type ErrorDetail } from '../errors';

type Source = 'body' | 'query' | 'params';

export function validate(schema: Schema<AnyObject>, source: Source = 'body'): RequestHandler {
  return async (req, _res, next) => {
    try {
      const parsed = await schema.validate(req[source], { abortEarly: false, stripUnknown: true });
      // Replace with the parsed value (coerced + stripped of unknown fields)

      (req as unknown as Record<string, unknown>)[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ValidationError) {
        const details: ErrorDetail[] = err.inner.length
          ? err.inner.map((e) => ({ field: e.path ?? undefined, message: e.message }))
          : [{ message: err.message }];
        next(AppError.validation('Validation failed', details));
        return;
      }
      next(err);
    }
  };
}
