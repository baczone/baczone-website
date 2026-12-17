'use strict';

const env = require('../config/env');

function notFound(req, res) {
  res.status(404).json({
    error: {
      message: 'This endpoint does not exist: ' + req.method + ' ' + req.originalUrl,
      code: 'NOT_FOUND',
    },
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
  let status = error.status || 500;
  let message = error.message || 'Something went wrong. Try again.';
  let code = error.code || 'ERROR';
  let details = error.details || null;

  if (error.name === 'ValidationError') {
    status = 400;
    code = 'VALIDATION_ERROR';
    details = Object.keys(error.errors || {}).map((key) => ({
      field: key,
      message: error.errors[key].message,
    }));
    message = 'Some of the values you sent are not valid.';
  } else if (error.name === 'CastError') {
    status = 400;
    code = 'INVALID_ID';
    message = 'That id is not valid.';
  } else if (error.code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    const field = Object.keys(error.keyValue || {})[0] || 'value';
    message = 'This ' + field + ' is already used.';
  } else if (error.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'The data you sent is too large. Try a smaller image.';
  } else if (error instanceof SyntaxError && 'body' in error) {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body is not valid JSON.';
  }

  if (status >= 500 && env.NODE_ENV !== 'test') {
    console.error('[error]', error);
  }

  res.status(status).json({ error: { message: message, code: code, details: details } });
}

module.exports = { notFound, errorHandler };
