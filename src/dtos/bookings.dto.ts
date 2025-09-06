// src/dtos/bookings.dto.ts
import { z } from "zod";

export const CreateBookingDTO = z.object({
  tutorUserId: z.string().min(1),
  wardId: z.string().min(1),
  // accept ISO with timezone/offset (e.g. "...Z")
  slotStart: z.string().datetime({ offset: true }),
  durationMin: z.number().int().positive(),
  pricePerHour: z.number().positive(),
});
export type CreateBookingInput = z.infer<typeof CreateBookingDTO>;

export const UpdateBookingStatusDTO = z.object({
  status: z.enum(["UPCOMING", "COMPLETED", "CANCELED"]),
});
export type UpdateBookingStatusInput = z.infer<typeof UpdateBookingStatusDTO>;
