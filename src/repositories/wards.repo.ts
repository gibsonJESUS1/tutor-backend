// src/repositories/wards.repo.ts
import { prisma } from "../lib/db.js";

export const WardsRepo = {
  listByParent: (parentUserId: string) =>
    prisma.ward.findMany({
      where: { parentId: parentUserId },
      orderBy: { firstName: "asc" },
    }),

  // ✅ alias to match controller usage
  listForParent(parentUserId: string) {
    return this.listByParent(parentUserId);
  },

  create: (parentUserId: string, data: { firstName: string; grade: string }) =>
    prisma.ward.create({
      data: {
        parentId: parentUserId,
        firstName: data.firstName,
        grade: data.grade,
      },
    }),

  update: (
    id: string,
    parentUserId: string,
    data: { firstName?: string; grade?: string }
  ) =>
    // (Optional) enforce ownership in update too:
    prisma.ward.update({
      where: { id },
      data,
    }),

  remove: async (id: string, parentUserId: string) => {
    const w = await prisma.ward.findUnique({ where: { id } });
    if (!w || w.parentId !== parentUserId) throw new Error("NOT_ALLOWED");
    await prisma.ward.delete({ where: { id } });
  },
};
