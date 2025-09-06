import type { Request, Response, CookieOptions } from "express";
import { RegisterDTO, LoginDTO } from "../dtos/auth.dto.js";
import { AuthService } from "../services/auth.service.js";
import { UsersRepo } from "../repositories/users.repo.js";
const isProd = process.env.NODE_ENV === "production";

// Use CookieOptions explicitly (works with Express v4/v5 typings)
const cookieOpts: CookieOptions = {
  httpOnly: true,
  sameSite: (isProd ? "none" : "lax") as CookieOptions["sameSite"],
  secure: isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
  // domain: isProd ? ".yourdomain.com" : undefined, // uncomment if needed
};

export const AuthController = {
  register: async (req: Request, res: Response) => {
    try {
      const data = RegisterDTO.parse(req.body);
      const out = await AuthService.register(data);
      res.cookie("token", out.token, cookieOpts);
      return res.status(201).json(out.user);
    } catch (e: any) {
      if (e?.message === "EMAIL_TAKEN") {
        return res.status(409).json({ error: "EMAIL_TAKEN" });
      }
      return res.status(400).json({ error: "BAD_REQUEST", details: String(e) });
    }
  },

  login: async (req: Request, res: Response) => {
    try {
      const data = LoginDTO.parse(req.body);
      const out = await AuthService.login(data);
      res.cookie("token", out.token, cookieOpts);
      return res.json(out.user);
    } catch (e: any) {
      if (e?.message === "INVALID_CREDENTIALS") {
        return res.status(401).json({ error: "INVALID_CREDENTIALS" });
      }
      return res.status(400).json({ error: "BAD_REQUEST", details: String(e) });
    }
  },
  me: async (req: Request, res: Response) => {
    const auth = (req as any).authUser ?? null;
    if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });

    try {
      const dbUser = await UsersRepo.findById(auth.sub);
      if (!dbUser) {
        return res.status(404).json({ error: "USER_NOT_FOUND" });
      }

      return res.json({
        sub: dbUser.id,
        role: dbUser.role,
        name: dbUser.name,
        email: dbUser.email,
        photoUrl: dbUser.photoUrl ?? null, // ✅ include photo
      });
    } catch (e) {
      return res.status(500).json({ error: "INTERNAL", message: String(e) });
    }
  },

  logout: async (_req: Request, res: Response) => {
    // Mirror the same options to ensure cookie removal in all browsers
    res.clearCookie("token", { ...cookieOpts, maxAge: undefined });
    return res.status(204).end();
  },
};
