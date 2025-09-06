export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly message: string,
    public readonly httpStatus = 400
  ) {
    super(message);
  }
}

export class NotFound extends AppError {
  constructor(msg = "Not found") {
    super("NOT_FOUND", msg, 404);
  }
}
export class Conflict extends AppError {
  constructor(msg = "Conflict") {
    super("CONFLICT", msg, 409);
  }
}
export class Unauthorized extends AppError {
  constructor(msg = "Unauthorized") {
    super("UNAUTHORIZED", msg, 401);
  }
}
export class Forbidden extends AppError {
  constructor(msg = "FORBIDDEN") {
    super("FORBIDDEN", msg, 403);
  }
}
