const logger = require('../utils/logger');

/**
 * 404 Not Found Middleware
 */
function notFoundHandler(req, res, next) {
  const error = new Error(`Resource Not Found - ${req.originalUrl}`);
  res.status(404);
  next(error);
}

/**
 * Global Centralized Error Handler
 */
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message || 'Internal Server Error';

  // Handle Mongoose CastError (invalid ObjectId format)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Resource not found with an invalid identifier.';
  }

  // Handle Mongoose ValidationError
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const validationMessages = Object.values(err.errors).map(val => val.message);
    message = validationMessages.join('. ');
  }

  // Handle Duplicate Key Error (E11000) without echoing the submitted value
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value entered for ${field}. Please use a different value.`;
  }

  // Handle Multer upload errors (file too large, too many files, etc.)
  if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image is too large. Maximum size is 5 MB per file.'
      : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Too many files. You can upload up to 5 images at a time.'
        : 'Image upload failed. Please check the files and try again.';
  }

  // Never leak internals for unexpected server errors in production
  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  logger.error(`[${req.method}] ${req.originalUrl} - Status ${statusCode}: ${err.message}`);

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {})
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
