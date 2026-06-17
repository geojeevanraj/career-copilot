import { z } from 'zod';

/**
 * Zod validation schema for candidate registration requests.
 */
export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  name: z.string().min(1, 'Name must not be empty').optional(),
});

/**
 * Zod validation schema for candidate login requests.
 */
export const LoginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password must be provided'),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
