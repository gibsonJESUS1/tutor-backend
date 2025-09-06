// src/repositories/users.repo.ts
import { prisma } from "../lib/db.js";
import type { Role, User } from "@prisma/client";

type CreateUserData = {
  name: string;
  email: string;
  role: Role;
  photoUrl?: string | null;
  passwordHash: string;
};

export const UsersRepo = {
  findByEmail: (email: string) =>
    prisma.user.findUnique({
      where: { email },
      // selecting explicitly ensures passwordHash is present at runtime
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        photoUrl: true,
        createdAt: true,
        passwordHash: true,
      },
    }),

  findById: (id: string) =>
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        photoUrl: true,
        createdAt: true,
        passwordHash: true,
      },
    }),

  create: (data: CreateUserData) =>
    prisma.user.create({
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        photoUrl: true,
        createdAt: true,
        passwordHash: true,
      },
    }),
};
