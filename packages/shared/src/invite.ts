import {z} from 'zod';

export const InviteInput = z.object({
  label: z.string().trim().max(60).default(''),
  trusted: z.boolean().default(false),
  maxUses: z.number().int().min(1).max(1000).nullable().default(1),
});
export type InviteInput = z.input<typeof InviteInput>;
export type InviteData = z.output<typeof InviteInput>;

export type Invite = {
  id: string;
  code: string;
  label: string;
  trusted: boolean;
  maxUses: number | null;
  uses: number;
  revoked: boolean;
  createdAt: string;
};

export type InvitePreview = {valid: boolean; trusted: boolean};

export const inviteOpen = (i: Pick<Invite, 'revoked' | 'maxUses' | 'uses'>) => !i.revoked && (i.maxUses === null || i.uses < i.maxUses);
