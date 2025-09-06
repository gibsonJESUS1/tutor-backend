// src/services/bookings.service.ts
import { BookingsRepo } from "../repositories/bookings.repo.js";

type CreateArgs = {
  tutorUserId: string;
  parentUserId: string;
  wardId: string;
  slotStart: Date;
  durationMin: number;
  pricePerHour: number;
};

type Status = "UPCOMING" | "COMPLETED" | "CANCELED";

export const BookingsService = {
  /** Create a booking (controller already enforces parent from JWT). */
  async create(input: CreateArgs) {
    // TODO: add clash detection / availability checks here
    return BookingsRepo.create({
      tutorUserId: input.tutorUserId,
      parentUserId: input.parentUserId,
      wardId: input.wardId,
      slotStart: input.slotStart,
      durationMin: input.durationMin,
      pricePerHour: input.pricePerHour,
    });
  },

  /**
   * Update booking status.
   * If switching to COMPLETED/CANCELED, use the specialized repo
   * methods so timestamps (completedAt/canceledAt) are set.
   */
  async updateStatus(id: string, status: Status) {
    if (status === "COMPLETED") return BookingsRepo.markCompleted(id);
    if (status === "CANCELED") return BookingsRepo.markCanceled(id);
    return BookingsRepo.updateStatus(id, status);
  },

  /** Explicit helpers used by controller endpoints (optional) */
  async setTutorConfirmed(id: string, confirmed: boolean) {
    return BookingsRepo.setTutorConfirm(id, confirmed);
  },

  async setParentConfirmed(id: string, confirmed: boolean) {
    return BookingsRepo.setParentConfirm(id, confirmed);
  },

  async cancel(id: string) {
    return BookingsRepo.markCanceled(id);
  },

  async complete(id: string) {
    return BookingsRepo.markCompleted(id);
  },

  /** List bookings for a tutor (raw list). */
  async byTutor(tutorUserId: string) {
    return BookingsRepo.byTutor(tutorUserId);
  },

  /**
   * Summary for tutor dashboard:
   * - earnings (total, paid, monthTotal)
   * - upcoming (id, at, duration, ward, parent, rate)
   * - completedCount (count of COMPLETED)
   */
  async tutorSummary(tutorUserId: string) {
    const [earnings, list] = await Promise.all([
      BookingsRepo.tutorEarningsTotals(tutorUserId),
      BookingsRepo.byTutor(tutorUserId),
    ]);

    const upcoming = list.filter((b) => b.status === "UPCOMING");
    const completedCount = list.filter((b) => b.status === "COMPLETED").length;

    return {
      earningsTotal: earnings.total,
      earningsPaid: earnings.paid,
      earningsThisMonth: earnings.monthTotal,
      completedCount,
      upcoming: upcoming.map((b) => ({
        id: b.id,
        at: b.slotStart,
        durationMin: b.durationMin,
        ward: { id: b.wardId, name: b.ward.firstName },
        parent: { id: b.parentUserId, name: b.parent.name },
        rate: b.pricePerHour,
      })),
    };
  },

  /** Bookings for the authenticated parent. */
  async byParent(parentUserId: string) {
    const rows = await BookingsRepo.byParent(parentUserId);
    return rows.map((b) => ({
      id: b.id,
      slotStart: b.slotStart.toISOString(),
      durationMin: b.durationMin,
      pricePerHour: b.pricePerHour,
      status: b.status.toLowerCase() as "upcoming" | "completed" | "canceled",
      tutor: {
        id: b.tutor.id,
        name: b.tutor.name,
        photoUrl: b.tutor.photoUrl ?? null,
      },
      ward: {
        id: b.ward.id,
        firstName: b.ward.firstName,
        grade: b.ward.grade,
      },
    }));
  },

  async tutorConfirm(id: string, confirmed: boolean) {
    const b = await BookingsRepo.setTutorConfirm(id, confirmed);
    if (b.parentConfirmedComplete && confirmed && b.status !== "COMPLETED") {
      await BookingsRepo.markCompleted(id);
    }
    return b;
  },

  async parentConfirm(id: string, confirmed: boolean) {
    const b = await BookingsRepo.setParentConfirm(id, confirmed);
    if (b.tutorConfirmedComplete && confirmed && b.status !== "COMPLETED") {
      await BookingsRepo.markCompleted(id);
    }
    return b;
  },
};
