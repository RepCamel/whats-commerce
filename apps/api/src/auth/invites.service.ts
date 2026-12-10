import {DB, type Db} from '../db/db';
import {getRandomValues} from 'node:crypto';
import {invites, users} from '../db/schema';
import {and, desc, eq, isNull, or, lt, sql} from 'drizzle-orm';
import {inviteOpen, type Invite, type InviteData, type InvitePreview} from '@wc/shared';
import {BadRequestException, Inject, Injectable, NotFoundException} from '@nestjs/common';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const newCode = () => Array.from(getRandomValues(new Uint8Array(12)), b => ALPHABET[b % ALPHABET.length]).join('');

const toInvite = (r: typeof invites.$inferSelect): Invite => ({
  id: r.id,
  code: r.code,
  label: r.label,
  trusted: r.trusted,
  maxUses: r.maxUses,
  uses: r.uses,
  revoked: !!r.revokedAt,
  createdAt: r.createdAt.toISOString(),
});

const INVALID_INVITE = 'This invite link isn’t valid anymore. Ask the store for a new one.';

@Injectable()
export class InvitesService {
  constructor(@Inject(DB) private db: Db) {}

  async list(): Promise<Invite[]> {
    const rows = await this.db.select().from(invites).orderBy(desc(invites.createdAt));
    return rows.map(toInvite);
  }

  async create(data: InviteData, createdBy: string): Promise<Invite> {
    const [row] = await this.db
      .insert(invites)
      .values({...data, code: newCode(), createdBy})
      .returning();
    return toInvite(row);
  }

  async revoke(id: string) {
    const [row] = await this.db.update(invites).set({revokedAt: new Date()}).where(eq(invites.id, id)).returning({id: invites.id});
    if (!row) throw new NotFoundException();
  }

  async preview(code: string): Promise<InvitePreview> {
    const [row] = await this.db.select().from(invites).where(eq(invites.code, code.toLowerCase()));
    return row && inviteOpen(toInvite(row)) ? {valid: true, trusted: row.trusted} : {valid: false, trusted: false};
  }

  async claim(tx: Tx, code: string) {
    const [row] = await tx
      .update(invites)
      .set({uses: sql`${invites.uses} + 1`})
      .where(and(eq(invites.code, code.toLowerCase()), isNull(invites.revokedAt), or(isNull(invites.maxUses), lt(invites.uses, invites.maxUses))))
      .returning({id: invites.id, trusted: invites.trusted});
    if (!row) throw new BadRequestException(INVALID_INVITE);
    return row;
  }

  async accept(userId: string, code: string) {
    const preview = await this.preview(code);
    if (!preview.valid) throw new BadRequestException(INVALID_INVITE);
    await this.db.transaction(async tx => {
      const [u] = await tx
        .select({role: users.role, scopes: users.scopes, inviteId: users.inviteId})
        .from(users)
        .where(eq(users.id, userId))
        .for('update');
      if (!u || u.role !== 'customer' || (!preview.trusted && u.inviteId) || (preview.trusted && u.scopes.includes('canReserve'))) return;
      const invite = await this.claim(tx, code);
      await tx
        .update(users)
        .set({
          inviteId: u.inviteId ?? invite.id,
          scopes: invite.trusted ? [...new Set([...u.scopes, 'canReserve' as const])] : u.scopes,
        })
        .where(eq(users.id, userId));
    });
  }
}
