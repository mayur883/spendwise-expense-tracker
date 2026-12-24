import { ApiError } from '../utils/ApiError.js';

/**
 * Validates request body, query, and params against Zod schemas.
 * Stores parsed output on req.validated (Express 5 treats req.query as read-only).
 */
export function validate({ body, query, params } = {}) {
  return (req, _res, next) => {
    const errors = [];
    req.validated = req.validated || {};

    const targets = [
      ['body', body, req.body ?? {}],
      ['query', query, req.query ?? {}],
      ['params', params, req.params ?? {}],
    ];

    for (const [key, schema, value] of targets) {
      if (!schema) continue;
      const result = schema.safeParse(value);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: key,
            field: issue.path.join('.') || key,
            message: issue.message,
          });
        }
      } else {
        req.validated[key] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, errors[0].message, errors));
    }

    return next();
  };
}
