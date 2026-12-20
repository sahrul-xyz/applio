export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    message: "Resource not found",
  });
}

export function errorHandler(err, req, res, next) {
  console.error(err.stack || err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    code: status === 500 ? "INTERNAL_ERROR" : err.code || "INTERNAL_ERROR",
    message: status === 500 ? "Internal server error" : err.message,
  });
}
