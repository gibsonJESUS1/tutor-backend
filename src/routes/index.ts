import { Router } from "express";
import tutors from "./tutors.routes.js";
import bookings from "./bookings.routes.js";
import wards from "./wards.routes.js";

const r = Router();
r.use("/tutors", tutors);
r.use("/bookings", bookings);
r.use("/wards", wards);
export default r;
