/**
 * Wraps an async route handler so that any thrown error
 * is automatically forwarded to Express error-handling middleware.
 * Eliminates the need for try/catch in every route.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
