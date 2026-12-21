import { ConflictError, NotFoundError, ValidationError } from '../lib/errors.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ValidationError) {
    return res.status(400).json({ error: 'validation_failed', field: err.field, message: err.message });
  }
  if (err instanceof NotFoundError) {
    return res.status(404).json({ error: 'not_found', message: err.message });
  }
  if (err instanceof ConflictError) {
    return res.status(409).json({ error: 'conflict', message: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'validation_failed', field: null, message: 'Request body is not valid JSON.' });
  }
  // Other request body problems (too large, bad encoding) come with their own 4xx status.
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: 'bad_request', message: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'internal_error', message: 'Something went wrong.' });
}