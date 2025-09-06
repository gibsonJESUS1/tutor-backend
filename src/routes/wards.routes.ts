// src/routes/wards.ts
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { WardsController } from "../controllers/wards.controller.js";

const r = Router();

// Parent-only
r.get("/", requireAuth, requireRole("PARENT"), WardsController.listMine);
r.post("/", requireAuth, requireRole("PARENT"), WardsController.create);
r.patch("/:id", requireAuth, requireRole("PARENT"), WardsController.update);
r.delete("/:id", requireAuth, requireRole("PARENT"), WardsController.remove);

export default r;
