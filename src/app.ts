import express from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
dotenv.config();

import api from "./routes/index.js";
import auth from "./routes/auth.routes.js";
import wards from "./routes/wards.routes.js";
import { prisma } from "./lib/db.js";
import { errorHandler } from "./middleware/errorHandler.js";
import upload from "./routes/upload.js";

const app = express();

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

// Core middleware (order matters for CORS+cookies)
app.use(
  cors({
    origin: FRONTEND_ORIGIN, // e.g. http://localhost:3000
    credentials: true, // allow cookies
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(morgan("dev"));

// Health (with DB ping)
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, db: "up", time: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ ok: false, db: "down", error: String(e) });
  }
});

// API
app.use("/api/auth", auth);
app.use("/api", api);
app.use("/api/upload", upload);
app.use("/api/wards", wards);

// Error handler (last)
app.use(errorHandler);

export default app;
