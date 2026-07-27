import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";

// A single reusable middleware factory instead of hand-rolling validation
// in every controller. Keeps controllers focused on logic, not on
// re-checking "did the client send a string here".
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: result.error.flatten().fieldErrors,
      });
    }
    req.body = result.data;
    return next();
  };
}

// Same idea as validate(), but for req.query instead of req.body — Express
// query params are always strings, so schemas using this should coerce
// types (e.g. z.coerce.number()) as needed.
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({
        error: "Invalid query parameters",
        details: result.error.flatten().fieldErrors,
      });
    }
    req.query = result.data as typeof req.query;
    return next();
  };
}
