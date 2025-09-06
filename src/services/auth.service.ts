// src/services/auth.service.ts
import { UsersRepo } from "../repositories/users.repo.js";
import { TutorsRepo } from "../repositories/tutors.repo.js"; // 👈 add this
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Role, User } from "@prisma/client";

type JwtPayload = {
  sub: string;
  role: Role;
  email: string;
  name: string;
};

const JWT_SECRET: jwt.Secret = (process.env.JWT_SECRET ?? "") as jwt.Secret;
const JWT_EXPIRES: jwt.SignOptions["expiresIn"] = (process.env.JWT_EXPIRES ??
  "7d") as jwt.SignOptions["expiresIn"];

function requireSecret(): jwt.Secret {
  if (
    !JWT_SECRET ||
    (typeof JWT_SECRET === "string" && JWT_SECRET.length === 0)
  ) {
    throw new Error("JWT_SECRET_NOT_SET");
  }
  return JWT_SECRET;
}

function signToken(payload: JwtPayload): string {
  const secret = requireSecret();
  const options: jwt.SignOptions = { expiresIn: JWT_EXPIRES };
  return jwt.sign(payload, secret, options);
}

type SafeUser = Pick<User, "id" | "name" | "email" | "role" | "photoUrl">;
type UserWithHash = User & { passwordHash: string };

export const AuthService = {
  async register(input: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }) {
    const existing = await UsersRepo.findByEmail(input.email);
    if (existing) throw new Error("EMAIL_TAKEN");

    const passwordHash = await bcrypt.hash(input.password, 12);

    const user = (await UsersRepo.create({
      name: input.name,
      email: input.email,
      role: input.role,
      photoUrl: null,
      passwordHash,
    })) as User;

    // 👇 Auto-create TutorProfile for tutors
    if (user.role === "TUTOR") {
      await TutorsRepo.createProfile(user.id, {
        headline: "New tutor – update your headline",
        bio: "Tell parents and students about yourself.",
        subjectsJson: [], // keep simple; can be edited later
        pricePerHour: 20, // sensible default
      });
    }

    const token = signToken({
      sub: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    });

    const safeUser: SafeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      photoUrl: user.photoUrl,
    };

    return { user: safeUser, token };
  },

  async login(input: { email: string; password: string }) {
    const found = await UsersRepo.findByEmail(input.email);
    if (!found) throw new Error("INVALID_CREDENTIALS");

    const user = found as unknown as UserWithHash;
    const ok = await bcrypt.compare(input.password, user.passwordHash);
    if (!ok) throw new Error("INVALID_CREDENTIALS");

    // 👇 Self-heal: if a tutor exists without a profile (legacy data), create it
    if (user.role === "TUTOR") {
      const profile = await TutorsRepo.getByUserId(user.id);
      if (!profile) {
        await TutorsRepo.createProfile(user.id, {
          headline: "New tutor – update your headline",
          bio: "Tell parents and students about yourself.",
          subjectsJson: [],
          pricePerHour: 20,
        });
      }
    }

    const token = signToken({
      sub: user.id,
      role: user.role,
      email: user.email,
      name: user.name,
    });

    const safeUser: SafeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      photoUrl: user.photoUrl,
    };

    return { user: safeUser, token };
  },

  verifyToken(token: string) {
    const secret = requireSecret();
    return jwt.verify(token, secret) as JwtPayload;
  },
};
