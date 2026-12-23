const env = require('../config/env');
const { AppError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} does not exist`,
    },
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const body = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.details) body.error.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains malformed JSON',
      },
    });
  }

  if (typeof err?.message === 'string' && err.message.includes('UNIQUE constraint failed')) {
    return res.status(409).json({
      error: {
        code: 'CONFLICT',
        message: 'A production order with that identifier already exists',
      },
    });
  }

  if (typeof err?.message === 'string' && err.message.includes('CHECK constraint failed')) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Data violates database integrity constraints',
      },
    });
  }

  if (env.nodeEnv !== 'test') {
    console.error('[UnhandledError]', err);
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: env.nodeEnv === 'production' ? 'An unexpected error occurred' : err.message,
    },
  });
}

module.exports = { notFoundHandler, errorHandler };