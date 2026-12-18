import { z } from 'zod';

const email = z.email().max(254).toLowerCase();

export const registerBody = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  // 72 bytes is the bcrypt limit used by Supabase Auth.
  password: z.string().min(8).max(72),
});

export const loginBody = z.object({ email, password: z.string().min(1).max(72) });

export const forgotPasswordBody = z.object({ email });

export type RegisterInput = z.infer<typeof registerBody>;
export type LoginInput = z.infer<typeof loginBody>;
