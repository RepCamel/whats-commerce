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
  password: z.string().min(1, 'Enter a password.').max(200),
});
export type Credentials = z.infer<typeof Credentials>;

export const SCOPES = ['canReserve'] as const;
export const Scope = z.enum(SCOPES);
export type Scope = z.infer<typeof Scope>;

export type Me = {id: string; username: string; role: Role; scopes: Scope[]};
export type Session = {token: string; user: Me};

export const Register = Credentials.extend({invite: z.string().trim().min(1, 'You need an invite link to join.').max(64)});
export type Register = z.infer<typeof Register>;

export type BuyerStats = {completed: number; backedOut: number; pending: number};

export type UserSummary = Me & {createdAt: string; stats: BuyerStats; invite: string | null};

export const SetRole = z.object({role: z.enum(['admin', 'customer'])});
export type SetRole = z.infer<typeof SetRole>;

export const SetScopes = z.object({scopes: z.array(Scope).max(SCOPES.length)});
export type SetScopes = z.infer<typeof SetScopes>;

export const isStaff = (role: Role | undefined) => role === 'owner' || role === 'admin';

export const hasScope = (u: Pick<Me, 'role' | 'scopes'> | undefined, scope: Scope) => !!u && (isStaff(u.role) || u.scopes.includes(scope));
