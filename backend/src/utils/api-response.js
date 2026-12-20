export function sendSuccess(res, { status = 200, message = "Request successful", data, meta } = {}) {
  const body = { success: true, message };
  if (data !== undefined) body.data = data;
  if (meta !== undefined) body.meta = meta;
  return res.status(status).json(body);
}

export function sendError(res, { status = 500, code = "INTERNAL_ERROR", message, errors } = {}) {
  const body = { success: false, code, message };
  if (errors !== undefined) body.errors = errors;
  return res.status(status).json(body);
}
