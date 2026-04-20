'use strict';

/**
 * Unified API response helpers.
 *
 * Every endpoint MUST use these to guarantee the shape:
 *   { success: boolean, message: string, data: any | null, error: { code, details } | null }
 */

/**
 * Send a successful JSON response.
 *
 * @param {import('express').Response} res
 * @param {{ data?: any, message?: string, statusCode?: number }} [opts]
 */
function success(res, { data = null, message = 'OK', statusCode = 200 } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    error: null,
  });
}

/**
 * Send an error JSON response.
 *
 * @param {import('express').Response} res
 * @param {{ message?: string, statusCode?: number, code?: string, details?: any }} [opts]
 */
function error(res, { message = 'Error', statusCode = 500, code = 'INTERNAL_ERROR', details = null } = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    error: { code, details },
  });
}

module.exports = { success, error };
