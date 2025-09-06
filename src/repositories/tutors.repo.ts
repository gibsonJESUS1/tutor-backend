import { prisma } from "../lib/db.js";
import type { Prisma } from "@prisma/client";

export const TutorsRepo = {
  // ---- Tutor profiles ----
  list: () =>
    prisma.tutorProfile.findMany({
      include: { user: true },
      orderBy: { rating: "desc" },
    }),

  getByUserId: (userId: string) =>
    prisma.tutorProfile.findUnique({
      where: { userId },
      include: { user: true },
    }),

  getByProfileId: (id: string) =>
    prisma.tutorProfile.findUnique({
      where: { id },
      include: { user: true },
    }),

  /** 👇 Create a TutorProfile for a given userId */
  createProfile: (
    userId: string,
    data: {
      headline: string;
      bio: string;
      subjectsJson: string[]; // will be stored in Prisma Json field
      pricePerHour: number;
    }
  ) =>
    prisma.tutorProfile.create({
      data: {
        userId,
        headline: data.headline,
        bio: data.bio,
        subjectsJson: data.subjectsJson as Prisma.InputJsonValue,
        pricePerHour: data.pricePerHour,
      },
    }),

  // ---- Availability (weekly) ----
  addWeekly: (tutorProfileId: string, weekday: number, time: string) =>
    prisma.tutorWeeklySlot.create({
      data: { tutorId: tutorProfileId, weekday, time },
    }),

  getWeeklyById: (slotId: string) =>
    prisma.tutorWeeklySlot.findUnique({ where: { id: slotId } }),

  removeWeekly: (slotId: string) =>
    prisma.tutorWeeklySlot.delete({ where: { id: slotId } }),

  // ---- Availability (one-off) ----
  addOneOff: (tutorProfileId: string, start: Date, end?: Date | null) =>
    prisma.tutorOneOffSlot.create({
      data: { tutorId: tutorProfileId, start, end: end ?? null },
    }),

  getOneOffById: (slotId: string) =>
    prisma.tutorOneOffSlot.findUnique({ where: { id: slotId } }),

  removeOneOff: (slotId: string) =>
    prisma.tutorOneOffSlot.delete({ where: { id: slotId } }),

  // ---- Fetch both kinds ----
  getAvailability: (tutorProfileId: string) =>
    Promise.all([
      prisma.tutorWeeklySlot.findMany({
        where: { tutorId: tutorProfileId },
        orderBy: [{ weekday: "asc" }, { time: "asc" }],
      }),
      prisma.tutorOneOffSlot.findMany({
        where: { tutorId: tutorProfileId },
        orderBy: { start: "asc" },
      }),
    ]),
    
  updateProfile: (userId: string, data: {
    headline: string;
    bio: string;
    experienceYears: number;
    education: any[];
    certifications: any[];
    languages: string[];
    videoUrl?: string | null;
    location?: string | null;
    timezone?: string | null;
    pricePerHour: number;
    subjects: string[];
    photoUrl?: string | null;
  }) =>
    prisma.$transaction(async (tx) => {
      const profile = await tx.tutorProfile.update({
        where: { userId },
        data: {
          headline: data.headline,
          bio: data.bio,
          experienceYears: data.experienceYears,
          education: data.education as Prisma.InputJsonValue,
          certifications: data.certifications as Prisma.InputJsonValue,
          languages: data.languages as Prisma.InputJsonValue,
          videoUrl: data.videoUrl ?? null,
          location: data.location ?? null,
          timezone: data.timezone ?? null,
          pricePerHour: data.pricePerHour,
          subjectsJson: data.subjects as Prisma.InputJsonValue,
        },
        include: { user: true },
      });

      if (typeof data.photoUrl !== "undefined") {
        await tx.user.update({
          where: { id: userId },
          data: { photoUrl: data.photoUrl },
        });
      }

      return profile;
    }),
};
