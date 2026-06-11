import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../errors';
import { logger } from '../config';

export const notFound: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const requestId = req.requestId;
  let appErr: AppError;

  if (err instanceof AppError) {
    appErr = err;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    appErr = mapPrismaError(err);
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    appErr = AppError.badRequest('Invalid database query');
  } else if (err && typeof err === 'object' && 'type' in err && (err as { type: string }).type === 'entity.parse.failed') {
    appErr = AppError.badRequest('Invalid JSON body');
  } else {
    appErr = AppError.internal('Internal server error', err);
  }

  if (appErr.status >= 500) {
    logger.error({ err, requestId, path: req.originalUrl, method: req.method }, 'request error');
  } else {
    logger.warn({ code: appErr.code, status: appErr.status, requestId, path: req.originalUrl }, appErr.message);
  }

  res.status(appErr.status).json({
    error: {
      code:      appErr.code,
      message:   appErr.message,
      details:   appErr.details,
      requestId,
    },
  });
};

function mapPrismaError(err: Prisma.PrismaClientKnownRequestError): AppError {
  switch (err.code) {
    case 'P2002': return AppError.conflict('Resource already exists');
    case 'P2003': return AppError.badRequest('Related resource does not exist');
    case 'P2025': return AppError.notFound('Resource not found');
    default:      return AppError.internal(`Database error: ${err.code}`, err);
  }
}
