import type { NextFunction, Request, Response } from "express";
import { AuthService } from "../services/auth.service.js";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const bearer = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : null;
    const token = (req as any).cookies?.token ?? bearer;
    if (!token) return res.status(401).json({ error: "UNAUTHENTICATED" });

    const payload = AuthService.verifyToken(token);
    (req as any).authUser = payload; // attach to request
    next();
  } catch {
    return res.status(401).json({ error: "UNAUTHENTICATED" });
  }
}

export function requireRole(...roles: Array<"PARENT" | "TUTOR" | "ADMIN">) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).authUser;
    if (!user) return res.status(401).json({ error: "UNAUTHENTICATED" });
    if (!roles.includes(user.role))
      return res.status(403).json({ error: "FORBIDDEN" });
    next();
  };
}
