import {z} from 'zod';

export const ROLES = ['owner', 'admin', 'customer'] as const;
export const Role = z.enum(ROLES);
export type Role = z.infer<typeof Role>;

export const Credentials = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Usernames need at least 3 characters.')
    .max(32, 'Usernames can be up to 32 characters.')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Usernames can use letters, numbers, dots, dashes and underscores.'),
  password: z.string().min(8, 'Passwords need at least 8 characters.').max(200),
});
export type Credentials = z.infer<typeof Credentials>;

export type Me = {id: string; username: string; role: Role};
export type Session = {token: string; user: Me};

export type UserSummary = Me & {createdAt: string};

export const SetRole = z.object({role: z.enum(['admin', 'customer'])});
export type SetRole = z.infer<typeof SetRole>;

export const isStaff = (role: Role | undefined) => role === 'owner' || role === 'admin';
