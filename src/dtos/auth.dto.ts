import { z } from "zod";

export const RegisterDTO = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["PARENT", "TUTOR"]), // for now only these roles can register
});

export type RegisterInput = z.infer<typeof RegisterDTO>;

export const LoginDTO = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export type LoginInput = z.infer<typeof LoginDTO>;
