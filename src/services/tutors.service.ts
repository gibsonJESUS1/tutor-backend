// src/services/tutors.service.ts
import { NotFound } from "../lib/errors.js";
import { TutorsRepo } from "../repositories/tutors.repo.js";
import type { TutorProfile, User } from "@prisma/client";
import { DateTime } from "luxon";

export type ExpandedSlot = {
  id: string; // stable unique id (weekly + date or oneoff id)
  label: string; // nice human label
  startIso: string; // ISO in the tutor’s (requested) timezone
  source: "weekly" | "oneoff";
};

type TutorWithUser = TutorProfile & { user: User };

export const TutorsService = {
  async list() {
    const rows: TutorWithUser[] = await TutorsRepo.list();
    return rows.map((t) => ({
      id: t.userId,
      name: t.user.name,
      photo: t.user.photoUrl,
      headline: t.headline,
      subjects: (t.subjectsJson as string[]) ?? [],
      pricePerHour: t.pricePerHour,
      rating: t.rating,
      reviewsCount: t.reviewsCount,
    }));
  },

  async detail(userId: string) {
    const t: TutorWithUser | null = await TutorsRepo.getByUserId(userId);
    if (!t) throw new NotFound("Tutor not found");
    return {
      id: t.userId,
      name: t.user.name,
      user: { photoUrl: t.user.photoUrl },
      headline: t.headline,
      bio: t.bio,
      experienceYears: t.experienceYears,
      pricePerHour: t.pricePerHour,
      subjects: (t.subjectsJson as string[]) ?? [],
      education: (t.education as any[]) ?? [],
      certifications: (t.certifications as any[]) ?? [],
      languages: (t.languages as string[]) ?? [],
      videoUrl: t.videoUrl ?? null,
      location: t.location ?? null,
      timezone: t.timezone ?? null,
      rating: t.rating,
      reviewsCount: t.reviewsCount,
    };
  },

  async addWeekly(userId: string, weekday: number, time: string) {
    const profile = await TutorsRepo.getByUserId(userId);
    if (!profile) throw new NotFound("Tutor not found");
    return TutorsRepo.addWeekly(profile.id, weekday, time);
  },

  async addOneOff(userId: string, start: Date, end?: Date | null) {
    const profile = await TutorsRepo.getByUserId(userId);
    if (!profile) throw new NotFound("Tutor not found");
    return TutorsRepo.addOneOff(profile.id, start, end);
  },

  async availability(userId: string) {
    const profile = await TutorsRepo.getByUserId(userId);
    if (!profile) throw new NotFound("Tutor not found");
    const [weekly, oneoff] = await TutorsRepo.getAvailability(profile.id);
    return { weekly, oneoff };
  },

  /**
   * Expand weekly + one-off into concrete datetimes for the next `days` days.
   * - Respects timezone
   * - Skips past times and booked one-offs
   */
  async expandedAvailability(
    userId: string,
    days: number,
    tz?: string
  ): Promise<{ slots: ExpandedSlot[] }> {
    const profile = await TutorsRepo.getByUserId(userId);
    if (!profile) throw new NotFound("Tutor not found");

    const zone = (tz || profile.timezone || "UTC").toString();
    const now = DateTime.now().setZone(zone);

    const [weekly, oneoff] = await TutorsRepo.getAvailability(profile.id);

    // 1) One-off future, not booked, within window
    const windowEnd = now.plus({ days });
    const oneoffSlots: ExpandedSlot[] = oneoff
      .filter((o) => !o.isBooked)
      .map((o) => DateTime.fromJSDate(o.start).setZone(zone))
      .filter((dt) => dt >= now && dt <= windowEnd)
      .map((dt) => ({
        id: `o:${dt.toISO()}`, // use ISO for uniqueness
        startIso: dt.toISO()!,
        source: "oneoff" as const,
        label: dt.toFormat("ccc, LLL d • h:mma ZZZZ"),
      }));

    // 2) Expand weekly over the window
    const weeklySlots: ExpandedSlot[] = [];
    for (let i = 0; i < days; i++) {
      const day = now.startOf("day").plus({ days: i });
      const dow = day.weekday % 7; // luxon: Mon=1..Sun=7  -> we want Sun=0..Sat=6
      weekly
        .filter((w) => w.weekday === (dow === 7 ? 0 : dow))
        .forEach((w) => {
          // w.time = "HH:mm"
          const [h, m] = w.time.split(":").map(Number);
          const dt = day.set({ hour: h, minute: m, second: 0, millisecond: 0 });
          if (dt > now && dt <= windowEnd) {
            weeklySlots.push({
              id: `w:${w.id}:${dt.toISODate()}`, // stable per date
              startIso: dt.toISO()!,
              source: "weekly",
              label: dt.toFormat("ccc, LLL d • h:mma ZZZZ"),
            });
          }
        });
    }

    // 3) Merge & sort; if a one-off and weekly collide at same instant, keep one-off
    const byKey = new Map<string, ExpandedSlot>();
    [...weeklySlots, ...oneoffSlots].forEach((s) => {
      const key = s.startIso;
      // prefer one-off over weekly at the same time
      if (!byKey.has(key) || s.source === "oneoff") byKey.set(key, s);
    });

    const slots = [...byKey.values()].sort((a, b) =>
      a.startIso > b.startIso ? 1 : -1
    );
    return { slots };
  },
};
