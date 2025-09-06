import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { prisma } from "../lib/db.js";

import {
  CreateBookingDTO,
  UpdateBookingStatusDTO,
} from "../dtos/bookings.dto.js";
import { BookingsService } from "../services/bookings.service.js";
import { WardsRepo } from "../repositories/wards.repo.js";
import { TutorsRepo } from "../repositories/tutors.repo.js";

// ───────────────── helpers ─────────────────
const isAdmin = (r?: Role) => r === "ADMIN";
const isTutor = (r?: Role) => r === "TUTOR";
const isParent = (r?: Role) => r === "PARENT";

// ───────────────── controller ──────────────
export const BookingsController = {
  // Parents create bookings. parentUserId is taken from JWT (never body).
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (!isParent(auth.role) && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }

      const b = CreateBookingDTO.parse(req.body);

      // 1) Ward must belong to this parent
      const ward = await WardsRepo.listByParent(auth.sub).then((ws) =>
        ws.find((w) => w.id === b.wardId)
      );
      if (!ward) {
        return res.status(403).json({
          error: "FORBIDDEN",
          message: "Ward does not belong to the authenticated parent.",
        });
      }

      // 2) Tutor profile must exist
      const tutorProfile = await TutorsRepo.getByUserId(b.tutorUserId);
      if (!tutorProfile)
        return res.status(404).json({ error: "TUTOR_NOT_FOUND" });

      // (Optional) clash/availability checks go here

      const created = await BookingsService.create({
        tutorUserId: b.tutorUserId,
        parentUserId: auth.sub,
        wardId: b.wardId,
        slotStart: new Date(b.slotStart),
        durationMin: b.durationMin,
        pricePerHour: b.pricePerHour,
      });

      return res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },

  // Tutor (or admin) sets status directly (rarely used now that we confirm).
  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (!isTutor(auth.role) && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }

      const { status } = UpdateBookingStatusDTO.parse(req.body);

      // verify this booking belongs to this tutor (unless admin)
      const owns = await BookingsService.byTutor(auth.sub).then((list) =>
        list.some((b) => b.id === req.params.id)
      );
      if (!owns && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      if (status === "COMPLETED") {
        const b = await prisma.booking.findUnique({
          where: { id: req.params.id },
        });
        if (!b) return res.status(404).json({ error: "NOT_FOUND" });
        if (auth.role !== "ADMIN" && auth.sub !== b.tutorUserId) {
          return res.status(403).json({ error: "FORBIDDEN" });
        }
        const end = new Date(b.slotStart.getTime() + b.durationMin * 60000);
        if (new Date() < end) {
          return res.status(400).json({ error: "TOO_EARLY_TO_COMPLETE" });
        }
      }

      const out = await BookingsService.updateStatus(req.params.id, status);
      return res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Tutor bookings list
  async byTutor(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (auth.sub !== req.params.id && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const out = await BookingsService.byTutor(req.params.id);
      return res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Tutor dashboard summary (earnings + upcoming)
  async tutorSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (auth.sub !== req.params.id && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const out = await BookingsService.tutorSummary(req.params.id);
      return res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Parent bookings (authenticated parent)
  async byParent(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (!isParent(auth.role) && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const out = await BookingsService.byParent(auth.sub);
      return res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Tutor confirms completion (sets tutorConfirmedComplete; auto-completes if parent also confirmed)
  async confirmByTutor(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (!isTutor(auth.role) && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const { confirmed } = (req.body ?? {}) as { confirmed?: boolean };
      const out = await BookingsService.tutorConfirm(
        req.params.id,
        !!confirmed
      );
      return res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Parent confirms completion (sets parentConfirmedComplete; auto-completes if tutor also confirmed)
  async confirmByParent(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });
      if (!isParent(auth.role) && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }
      const { confirmed } = (req.body ?? {}) as { confirmed?: boolean };
      const out = await BookingsService.parentConfirm(
        req.params.id,
        !!confirmed
      );
      return res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Cancel booking — allowed for the owning parent, owning tutor, or admin
  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      const auth = (req as any).authUser as
        | { sub: string; role: Role }
        | undefined;
      if (!auth) return res.status(401).json({ error: "UNAUTHENTICATED" });

      let owns = false;
      if (isParent(auth.role)) {
        const mine = await BookingsService.byParent(auth.sub);
        owns = mine.some((b) => b.id === req.params.id);
      } else if (isTutor(auth.role)) {
        const mine = await BookingsService.byTutor(auth.sub);
        owns = mine.some((b) => b.id === req.params.id);
      }

      if (!owns && !isAdmin(auth.role)) {
        return res.status(403).json({ error: "FORBIDDEN" });
      }

      await BookingsService.updateStatus(req.params.id, "CANCELED");
      return res.status(204).end();
    } catch (e) {
      next(e);
    }
  },
};
