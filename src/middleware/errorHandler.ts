import { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    return res
      .status(err.httpStatus)
      .json({ error: err.code, message: err.message });
  }
  console.error(err);
  return res
    .status(500)
    .json({ error: "INTERNAL", message: "Something went wrong" });
}
