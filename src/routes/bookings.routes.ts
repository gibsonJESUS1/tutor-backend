import { Router } from "express";
import { BookingsController } from "../controllers/bookings.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const r = Router();

r.post("/", requireAuth, requireRole("PARENT"), BookingsController.create);
r.patch(
  "/:id",
  requireAuth,
  requireRole("TUTOR", "ADMIN"),
  BookingsController.updateStatus
);

// confirmations
r.post(
  "/:id/confirm/tutor",
  requireAuth,
  requireRole("TUTOR", "ADMIN"),
  BookingsController.confirmByTutor
);
r.post(
  "/:id/confirm/parent",
  requireAuth,
  requireRole("PARENT", "ADMIN"),
  BookingsController.confirmByParent
);

// lists/summaries
r.get(
  "/tutor/:id",
  requireAuth,
  requireRole("TUTOR", "ADMIN"),
  BookingsController.byTutor
);
r.get(
  "/tutor/:id/summary",
  requireAuth,
  requireRole("TUTOR", "ADMIN"),
  BookingsController.tutorSummary
);
r.get("/mine", requireAuth, BookingsController.byParent);

export default r;
