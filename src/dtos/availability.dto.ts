import { z } from "zod";

export const AddWeeklyDTO = z.object({
  weekday: z.number().int().min(0).max(6), // 0..6
  time: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:mm (24h)"),
});
export type AddWeeklyInput = z.infer<typeof AddWeeklyDTO>;

export const AddOneOffDTO = z.object({
  start: z.string().datetime(),
  end: z.string().datetime().nullable().optional(),
});
export type AddOneOffInput = z.infer<typeof AddOneOffDTO>;
