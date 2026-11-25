/**
 * Utility functions for consistent, standardized JSON API responses.
 * Follows the approved project response envelopes:
 * Success: { success: true, message: "...", data: ... }
 * Error:   { success: false, message: "...", error: { code: "...", details: ... } }
 */

/**
 * Format and send a successful HTTP response.
 *
 * @param {import('express').Response} res - Express response object
 * @param {*} data - Payload data (object, array, etc.)
 * @param {string} [message='Request completed successfully'] - Human-readable success message
 * @param {number} [statusCode=200] - HTTP status code
 */
export function successResponse(res, data = {}, message = 'Request completed successfully', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

/**
 * Format and send an error HTTP response.
 * Never exposes database credentials, passwords, or raw internal stack traces.
 *
 * @param {import('express').Response} res - Express response object
 * @param {string} [message='An error occurred processing the request'] - Safe client-facing message
 * @param {string} [code='INTERNAL_ERROR'] - Error code identifier
 * @param {*} [details=null] - Optional non-sensitive error details (e.g., validation field errors)
 * @param {number} [statusCode=500] - HTTP status code
 */
export function errorResponse(res, message = 'An error occurred processing the request', code = 'INTERNAL_ERROR', details = null, statusCode = 500) {
  const payload = {
    success: false,
    message,
    error: {
      code
    }
  };

  if (details !== null && details !== undefined) {
    payload.error.details = details;
  }

  return res.status(statusCode).json(payload);
}
