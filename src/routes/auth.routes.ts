import { Router } from "express";
import { AuthController } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();

r.post("/register", AuthController.register);
r.post("/login", AuthController.login);
r.get("/me", requireAuth, AuthController.me);
r.post("/logout", requireAuth, AuthController.logout);

export default r;
