// src/dtos/tutorProfile.dto.ts
import { z } from "zod";

// helper: if an empty array [] is sent, treat it as undefined (means “don’t change”)
const emptyArrayIsUndef = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(
    (v) => (Array.isArray(v) && v.length === 0 ? undefined : v),
    schema.optional()
  );

// helper: allow "", null, or string; normalize "" to undefined
const emptyStringIsUndef = () =>
  z
    .union([z.string(), z.literal(""), z.null()])
    .transform((v) => (v === "" ? undefined : v ?? undefined))
    .optional();

export const UpdateTutorProfileDTO = z.object({
  // All fields are OPTIONAL for PATCH-like updates.
  // If provided, they must pass the same validations you had before.

  headline: z.string().min(4).max(120).optional(),
  bio: z.string().min(10).max(5000).optional(),
  experienceYears: z.number().int().min(0).max(60).optional(),

  education: emptyArrayIsUndef(
    z.array(
      z.object({
        school: z.string().min(2),
        degree: z.string().min(2),
        startYear: z.number().int().min(1900).max(2100).optional(),
        endYear: z.number().int().min(1900).max(2100).optional(),
      })
    )
  ),

  certifications: emptyArrayIsUndef(
    z.array(
      z.object({
        name: z.string().min(2),
        issuer: z.string().min(2),
        year: z.number().int().min(1900).max(2100).optional(),
      })
    )
  ),

  languages: emptyArrayIsUndef(z.array(z.string().min(2))),

  // optional URLs/strings: accept "", null → normalize to undefined so repo ignores them
  videoUrl: z.string().url().optional().nullable(),
  location: emptyStringIsUndef(),
  timezone: emptyStringIsUndef(),

  pricePerHour: z.number().positive().max(1000).optional(),

  // subjects: when provided, must have ≥1; empty [] = undefined (no change)
  subjects: emptyArrayIsUndef(z.array(z.string().min(2)).min(1)),

  // stored on User table
  photoUrl: z.string().url().optional().nullable(),
});

export type UpdateTutorProfileInput = z.infer<typeof UpdateTutorProfileDTO>;
