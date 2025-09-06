// src/controllers/wards.controller.ts
import type { Request, Response, NextFunction } from "express";
import { WardsRepo } from "../repositories/wards.repo.js";

export const WardsController = {
  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      const parent = (req as any).authUser?.sub as string | undefined;
      if (!parent) return res.status(401).json({ error: "UNAUTHENTICATED" });
      const wards = await WardsRepo.listByParent(parent);
      res.json(wards);
    } catch (e) {
      next(e);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const parent = (req as any).authUser?.sub as string | undefined;
      if (!parent) return res.status(401).json({ error: "UNAUTHENTICATED" });
      const { firstName, grade } = req.body ?? {};
      if (!firstName || !grade) {
        return res
          .status(400)
          .json({
            error: "BAD_REQUEST",
            message: "firstName and grade are required",
          });
      }
      const created = await WardsRepo.create(parent, { firstName, grade });
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const parent = (req as any).authUser?.sub as string | undefined;
      if (!parent) return res.status(401).json({ error: "UNAUTHENTICATED" });
      const { firstName, grade } = req.body ?? {};
      const updated = await WardsRepo.update(req.params.id, parent, {
        firstName,
        grade,
      });
      res.json(updated);
    } catch (e) {
      next(e);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const parent = (req as any).authUser?.sub as string | undefined;
      if (!parent) return res.status(401).json({ error: "UNAUTHENTICATED" });
      await WardsRepo.remove(req.params.id, parent);
      res.status(204).end();
    } catch (e) {
      if ((e as Error).message === "NOT_ALLOWED") {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      next(e);
    }
  },
};
