import { z } from 'zod';

const MAX_USERNAME_LENGTH = 64;
const MAX_PASSWORD_LENGTH = 128;

export const loginBodySchema = z.object({
  username: z
    .string({ required_error: 'Username is required', invalid_type_error: 'Username must be text' })
    .trim()
    .min(1, 'Username is required')
    .max(MAX_USERNAME_LENGTH, `Username must be at most ${MAX_USERNAME_LENGTH} characters`),
  password: z
    .string({ required_error: 'Password is required', invalid_type_error: 'Password must be text' })
    .min(1, 'Password is required')
    .max(MAX_PASSWORD_LENGTH, `Password must be at most ${MAX_PASSWORD_LENGTH} characters`),
});
