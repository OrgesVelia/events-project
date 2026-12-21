import { ValidationError } from "./errors.js";
export function parsePaging(query) {
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  const offset = query.offset === undefined ? 0 : Number(query.offset);
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw new ValidationError('limit must be an integer from 1 to 200', 'limit');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new ValidationError('offset must be an integer of 0 or more', 'offset');
  }
  return { limit, offset };
}