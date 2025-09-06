// src/routes/health.ts
import { Router } from "express";
import { BookingsController } from "../controllers/bookings.controller.js";
import { requireAuth } from "../middleware/auth.js";
const r = Router();

r.get("/", (_req, res) => res.json({ ok: true }));
r.post("/", requireAuth, BookingsController.create);
r.get("/tutor/:id", requireAuth, BookingsController.byTutor);

// optional: parent list
r.get("/parent/:id", requireAuth, BookingsController.byParent);

// NEW confirmations
r.post("/:id/confirm/tutor", requireAuth, BookingsController.tutorConfirm);
r.post("/:id/confirm/parent", requireAuth, BookingsController.parentConfirm);
r.post("/:id/cancel", requireAuth, BookingsController.cancel);

// Earnings summary for tutor
r.get("/tutor/:id/summary", requireAuth, BookingsController.tutorEarnings);

export default r;
