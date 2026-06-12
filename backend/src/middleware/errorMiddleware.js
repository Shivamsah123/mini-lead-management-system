/**
 * Global error handling middleware.
 * Captures all unhandled errors thrown inside express handlers and wraps them in clean JSON outputs.
 */
const errorMiddleware = (err, req, res, next) => {
  // If headers have already been sent, delegate to default express error handler
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  console.error(`[ERROR MIDDLEWARE] Caught error on ${req.method} ${req.originalUrl}:`, err);

  res.status(statusCode).json({
    error: err.message || 'An unexpected internal server error occurred.',
    // Only return stack trace in development mode for debugging
    ...(isProduction ? {} : { stack: err.stack }),
  });
};

module.exports = errorMiddleware;
