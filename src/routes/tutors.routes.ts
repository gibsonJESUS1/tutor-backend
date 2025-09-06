// src/routes/tutors.ts
import { Router } from "express";
import { TutorsController } from "../controllers/tutors.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const r = Router();

// Public routes
r.get("/", TutorsController.list);
r.get("/:id", TutorsController.detail);
r.get("/:id/availability", TutorsController.availability);
r.get("/:id/availability/expanded", TutorsController.expandedAvailability);

// Authenticated tutor routes
r.post(
  "/:id/availability/weekly",
  requireAuth,
  requireRole("TUTOR"),
  TutorsController.addWeekly
);
r.delete(
  "/:id/availability/weekly/:slotId",
  requireAuth,
  requireRole("TUTOR"),
  TutorsController.removeWeekly
);

r.post(
  "/:id/availability/oneoff",
  requireAuth,
  requireRole("TUTOR"),
  TutorsController.addOneOff
);
r.delete(
  "/:id/availability/oneoff/:slotId",
  requireAuth,
  requireRole("TUTOR"),
  TutorsController.removeOneOff
);

// Profile update (tutor or admin only)
r.post(
  "/:id/profile",
  requireAuth,
  requireRole("TUTOR"),
  TutorsController.updateProfile
);

export default r;
