import { errorResponse } from '../utils/responseFormatter.js';

/**
 * 404 handler for routes not found in the application.
 */
export function notFoundHandler(req, res) {
  return errorResponse(
    res,
    `Cannot ${req.method} ${req.originalUrl} - endpoint not found.`,
    'RESOURCE_NOT_FOUND',
    null,
    404
  );
}

/**
 * Centralized error-handling middleware for Express.
 * Catches all forwarded errors, logs diagnostics in development,
 * and formats clean, safe responses without leaking stack traces or database secrets.
 */
export function errorHandler(err, req, res, _next) {
  // Diagnostic log for backend visibility
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[E2 ErrorHandler] [${req.method} ${req.originalUrl}]`, err.name || 'Error', ':', err.message);
  }

  // Handle JSON parse errors from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return errorResponse(
      res,
      'Malformed JSON payload in request body.',
      'MALFORMED_JSON',
      null,
      400
    );
  }

  // Handle Validation errors (from E1 or E2)
  if (err.name === 'ValidationError' || err.code === 'VALIDATION_ERROR') {
    return errorResponse(
      res,
      err.message || 'Validation failed for request input.',
      'VALIDATION_ERROR',
      err.details || null,
      400
    );
  }

  // Handle Not Found errors (from E1 service or E2)
  if (err.name === 'NotFoundError' || err.code === 'NOT_FOUND') {
    return errorResponse(
      res,
      err.message || 'The requested resource was not found.',
      'NOT_FOUND',
      null,
      404
    );
  }

  // Handle Database Operation errors from E1 service
  if (err.name === 'DatabaseOperationError' || err.code === 'DATABASE_ERROR') {
    if (err.code === 'DATABASE_UNAVAILABLE') {
      return errorResponse(
        res,
        'Database service is currently unavailable. Please check database connectivity.',
        'DATABASE_UNAVAILABLE',
        null,
        503
      );
    }

    if (err.code === 'FOREIGN_KEY_CONSTRAINT') {
      return errorResponse(
        res,
        err.message || 'Operation violated a relational constraint.',
        'FOREIGN_KEY_CONSTRAINT',
        null,
        409
      );
    }

    if (err.code === 'DUPLICATE_VALUE') {
      return errorResponse(
        res,
        err.message || 'A duplicate record already exists with the given unique value.',
        'DUPLICATE_RECORD',
        null,
        409
      );
    }

    if (err.code === 'CHECK_CONSTRAINT') {
      return errorResponse(
        res,
        err.message || 'Data violates a database check constraint.',
        'CHECK_CONSTRAINT',
        null,
        400
      );
    }

    return errorResponse(
      res,
      'A database error occurred while processing the request.',
      'DATABASE_ERROR',
      null,
      500
    );
  }

  // Handle Downstream Engine Unavailable / Timeout
  if (err.code === 'ENGINE_UNAVAILABLE') {
    return errorResponse(
      res,
      err.message || 'Downstream engine is currently unavailable.',
      'ENGINE_UNAVAILABLE',
      err.details || null,
      503
    );
  }

  if (err.code === 'REQUEST_TIMEOUT') {
    return errorResponse(
      res,
      err.message || 'Request timed out waiting for engine response.',
      'REQUEST_TIMEOUT',
      err.details || null,
      504
    );
  }

  // Fallback generic internal error (sanitizes 500 messages to never leak internal secrets)
  const statusCode = typeof err.statusCode === 'number' ? err.statusCode : 500;
  const clientMessage =
    statusCode >= 500
      ? 'An unexpected internal server error occurred.'
      : err.message || 'An error occurred processing the request.';

  return errorResponse(
    res,
    clientMessage,
    err.code || 'INTERNAL_SERVER_ERROR',
    null,
    statusCode
  );
}
