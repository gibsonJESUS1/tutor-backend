import { prisma } from "../lib/db.js";

export const BookingsRepo = {
  // --- mutations ---
  create: (data: {
    tutorUserId: string;
    parentUserId: string;
    wardId: string;
    slotStart: Date;
    durationMin: number;
    pricePerHour: number;
  }) => prisma.booking.create({ data: { ...data, status: "UPCOMING" } }),

  updateStatus: (id: string, status: "UPCOMING" | "COMPLETED" | "CANCELED") =>
    prisma.booking.update({ where: { id }, data: { status } }),

  markCompleted: (id: string) =>
    prisma.booking.update({
      where: { id },
      data: { status: "COMPLETED", completedAt: new Date() },
    }),

  markCanceled: (id: string) =>
    prisma.booking.update({
      where: { id },
      data: { status: "CANCELED", canceledAt: new Date() },
    }),

  setTutorConfirm: (id: string, confirmed: boolean) =>
    prisma.booking.update({
      where: { id },
      data: { tutorConfirmedComplete: confirmed },
      include: { parent: true, ward: true },
    }),

  setParentConfirm: (id: string, confirmed: boolean) =>
    prisma.booking.update({
      where: { id },
      data: { parentConfirmedComplete: confirmed },
      include: { tutor: true, ward: true },
    }),

  // --- queries ---
  byParent: (parentUserId: string) =>
    prisma.booking.findMany({
      where: { parentUserId },
      include: { tutor: true, ward: true },
      orderBy: { slotStart: "asc" },
    }),

  byTutor: (tutorUserId: string) =>
    prisma.booking.findMany({
      where: { tutorUserId },
      include: { parent: true, ward: true },
      orderBy: { slotStart: "asc" },
    }),

  // Only count bookings that are COMPLETED and BOTH confirmed
  tutorEarningsTotals: async (tutorUserId: string) => {
    const completed = await prisma.booking.findMany({
      where: {
        tutorUserId,
        status: "COMPLETED",
        tutorConfirmedComplete: true,
        parentConfirmedComplete: true,
      },
      select: {
        durationMin: true,
        pricePerHour: true,
        completedAt: true,
        isPaid: true,
      },
      orderBy: { completedAt: "desc" },
    });

    const total = completed.reduce(
      (sum, b) => sum + (b.durationMin / 60) * b.pricePerHour,
      0
    );
    const paid = completed
      .filter((b) => b.isPaid)
      .reduce((sum, b) => sum + (b.durationMin / 60) * b.pricePerHour, 0);

    // current month totals
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth();
    const monthCompleted = completed.filter(
      (b) =>
        b.completedAt &&
        b.completedAt.getUTCFullYear() === y &&
        b.completedAt.getUTCMonth() === m
    );
    const monthTotal = monthCompleted.reduce(
      (s, b) => s + (b.durationMin / 60) * b.pricePerHour,
      0
    );

    return { total, paid, monthTotal, count: completed.length };
  },
};
