export const errorHandler = (err, req, res, next) => {
  // Log full error server-side
  req.log?.error?.({ err }, 'Unhandled error');

  // Never leak stack traces or internal details to client
  const status = err.status || err.statusCode || 500;
  const message = status >= 500 ? 'Internal server error' : (err.message || 'Something went wrong');

  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};
