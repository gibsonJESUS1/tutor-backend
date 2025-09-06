// src/controllers/tutors.controller.ts
import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { DateTime } from "luxon";

import { TutorsService } from "../services/tutors.service.js";
import { TutorsRepo } from "../repositories/tutors.repo.js";
import { AddWeeklyDTO, AddOneOffDTO } from "../dtos/availability.dto.js";
import { UpdateTutorProfileDTO } from "../dtos/tutorProfile.dto.js";

// ---- helpers ---------------------------------------------------------------

const isAdmin = (r?: Role) => r === "ADMIN";

function requireOwnerOrAdmin(req: Request, tutorUserId: string) {
  const auth = (req as any).authUser as { sub: string; role: Role } | undefined;
  if (!auth) return { ok: false as const, code: 401 as const };
  if (auth.sub !== tutorUserId && !isAdmin(auth.role)) {
    return { ok: false as const, code: 403 as const };
  }
  return { ok: true as const, auth };
}

// Accept partial updates (e.g., just changing location)
const UpdateDTOPartial = UpdateTutorProfileDTO.partial();

// ---- controller ------------------------------------------------------------

export const TutorsController = {
  // List tutors (cards)
  async list(_req: Request, res: Response, next: NextFunction) {
    try {
      const out = await TutorsService.list();
      res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Public tutor detail by tutor userId
  async detail(req: Request, res: Response, next: NextFunction) {
    try {
      const out = await TutorsService.detail(req.params.id);
      res.json(out);
    } catch (e) {
      next(e);
    }
  },

  // Public availability by tutor userId (raw weekly + oneoff)
  async availability(req: Request, res: Response, next: NextFunction) {
    try {
      const out = await TutorsService.availability(req.params.id);
      res.json(out); // { weekly, oneoff }
    } catch (e) {
      next(e);
    }
  },

  // ---------- NEW: server-side weekly expansion ----------
  async expandedAvailability(req: Request, res: Response, next: NextFunction) {
    try {
      const tutorUserId = req.params.id;
      const profile = await TutorsRepo.getByUserId(tutorUserId);
      if (!profile) return res.status(404).json({ error: "TUTOR_NOT_FOUND" });

      const days = Math.max(1, Math.min(60, Number(req.query.days ?? 14)));
      const durationMin = Math.max(
        15,
        Math.min(240, Number(req.query.durationMin ?? 60))
      );

      const tz = profile.timezone || "UTC";
      const now = DateTime.now().setZone(tz);
      const startDay = now.startOf("day");

      const [weekly, oneoff] = await TutorsRepo.getAvailability(profile.id);

      type SlotOut = {
        id: string;
        startISO: string;
        label: string;
        durationMin: number;
        source: "oneoff" | "weekly";
      };

      const result: SlotOut[] = [];
      const taken = new Set<string>();

      // Include future one-offs that aren’t booked
      for (const o of oneoff) {
        const startLocal = DateTime.fromJSDate(o.start).setZone(tz);
        if (startLocal <= now) continue;
        if (o.isBooked) continue;

        // ✅ return UTC ISO with Z
        const startISO = startLocal
          .toUTC()
          .toISO({ suppressMilliseconds: true })!;

        result.push({
          id: o.id,
          startISO,
          label: startLocal.toFormat("ccc, LLL d • t ZZZZ"), // keep nice local label
          durationMin,
          source: "oneoff",
        });
      }

      // Map Luxon weekday (Mon=1..Sun=7) -> our 0..6 (Sun..Sat)
      // const toOurWeekday = (d: InstanceType<typeof DateTime>) => d.weekday % 7;

      // Expand weekly for next N days
      // helper stays the same
      const toOurWeekday = (d: InstanceType<typeof DateTime>) => d.weekday % 7;

      // weekly expansion
      for (let i = 0; i < days; i++) {
        const day = startDay.plus({ days: i });
        for (const w of weekly) {
          if (w.weekday !== toOurWeekday(day)) continue;

          const [hh, mm] = (w.time || "00:00").split(":").map(Number);
          const dtLocal = day.set({
            hour: hh || 0,
            minute: mm || 0,
            second: 0,
            millisecond: 0,
          });
          if (dtLocal <= now) continue;

          // ✅ return UTC ISO with Z
          const startISO = dtLocal
            .toUTC()
            .toISO({ suppressMilliseconds: true })!;
          if (taken.has(startISO)) continue;
          taken.add(startISO);

          result.push({
            id: `w-${w.id}-${dtLocal.toMillis()}`,
            startISO,
            label: dtLocal.toFormat("ccc, LLL d • t ZZZZ"), // local label
            durationMin,
            source: "weekly",
          });
        }
      }

      result.sort((a, b) => (a.startISO > b.startISO ? 1 : -1));
      res.json({ slots: result, timezone: tz, days, durationMin });
    } catch (e) {
      next(e);
    }
  },
  // -------------------------------------------------------

  // ---- Weekly slots --------------------------------------------------------

  async addWeekly(req: Request, res: Response, next: NextFunction) {
    try {
      const gate = requireOwnerOrAdmin(req, req.params.id);
      if (!gate.ok)
        return res
          .status(gate.code)
          .json({ error: gate.code === 401 ? "UNAUTHENTICATED" : "FORBIDDEN" });

      const { weekday, time } = AddWeeklyDTO.parse(req.body);

      const profile = await TutorsRepo.getByUserId(req.params.id);
      if (!profile) return res.status(404).json({ error: "TUTOR_NOT_FOUND" });

      const created = await TutorsRepo.addWeekly(profile.id, weekday, time);
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },

  async removeWeekly(req: Request, res: Response, next: NextFunction) {
    try {
      const gate = requireOwnerOrAdmin(req, req.params.id);
      if (!gate.ok)
        return res
          .status(gate.code)
          .json({ error: gate.code === 401 ? "UNAUTHENTICATED" : "FORBIDDEN" });

      await TutorsRepo.removeWeekly(req.params.slotId);
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  },

  // ---- One-off slots -------------------------------------------------------

  async addOneOff(req: Request, res: Response, next: NextFunction) {
    try {
      const gate = requireOwnerOrAdmin(req, req.params.id);
      if (!gate.ok)
        return res
          .status(gate.code)
          .json({ error: gate.code === 401 ? "UNAUTHENTICATED" : "FORBIDDEN" });

      const { start, end } = AddOneOffDTO.parse(req.body);

      const profile = await TutorsRepo.getByUserId(req.params.id);
      if (!profile) return res.status(404).json({ error: "TUTOR_NOT_FOUND" });

      const created = await TutorsRepo.addOneOff(
        profile.id,
        new Date(start),
        end ? new Date(end) : null
      );
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },

  async removeOneOff(req: Request, res: Response, next: NextFunction) {
    try {
      const gate = requireOwnerOrAdmin(req, req.params.id);
      if (!gate.ok)
        return res
          .status(gate.code)
          .json({ error: gate.code === 401 ? "UNAUTHENTICATED" : "FORBIDDEN" });

      await TutorsRepo.removeOneOff(req.params.slotId);
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  },

  // ---- Profile update (partial) -------------------------------------------

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const tutorUserId = req.params.id;

      const gate = requireOwnerOrAdmin(req, tutorUserId);
      if (!gate.ok)
        return res
          .status(gate.code)
          .json({ error: gate.code === 401 ? "UNAUTHENTICATED" : "FORBIDDEN" });

      // Accept partial body
      const patch = UpdateDTOPartial.parse(req.body);

      // Load existing to merge required fields (numbers, arrays)
      const existing = await TutorsRepo.getByUserId(tutorUserId);
      if (!existing) return res.status(404).json({ error: "TUTOR_NOT_FOUND" });

      const merged = {
        headline: patch.headline ?? existing.headline,
        bio: patch.bio ?? existing.bio,
        experienceYears: patch.experienceYears ?? existing.experienceYears ?? 0,
        education: patch.education ?? (existing.education as unknown[]) ?? [],
        certifications:
          patch.certifications ?? (existing.certifications as unknown[]) ?? [],
        languages: patch.languages ?? (existing.languages as string[]) ?? [],
        videoUrl:
          typeof patch.videoUrl === "undefined"
            ? existing.videoUrl
            : patch.videoUrl,
        location:
          typeof patch.location === "undefined"
            ? existing.location
            : patch.location,
        timezone:
          typeof patch.timezone === "undefined"
            ? existing.timezone
            : patch.timezone,
        pricePerHour: patch.pricePerHour ?? existing.pricePerHour,
        subjects: patch.subjects ?? (existing.subjectsJson as string[]) ?? [],
        photoUrl:
          typeof patch.photoUrl === "undefined"
            ? existing.user.photoUrl ?? null
            : patch.photoUrl,
      };

      const updated = await TutorsRepo.updateProfile(tutorUserId, merged);

      res.json({ ok: true, profile: updated });
    } catch (e) {
      next(e);
    }
  },
};
