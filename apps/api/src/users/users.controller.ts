import {DB, type Db} from '../db/db';
import {Owner, Staff} from '../auth/roles';
import {invites, users} from '../db/schema';
import {desc, eq, type SQL} from 'drizzle-orm';
import {UserId, ZodBody} from '@ex-operato/api-kit';
import {PurchasesService} from '../purchases/purchases.service';
import {SetRole, SetScopes, type UserDetail, type UserSummary} from '@wc/shared';
import {BadRequestException, Controller, Delete, Get, HttpCode, Inject, NotFoundException, Param, ParseUUIDPipe, Put} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});

@Staff()
@Controller('users')
export class UsersController {
  constructor(
    @Inject(DB) private db: Db,
    private purchases: PurchasesService,
  ) {}

  private async summaries(where?: SQL): Promise<UserSummary[]> {
    const rows = await this.db
      .select({
        id: users.id,
        username: users.username,
        role: users.role,
        scopes: users.scopes,
        createdAt: users.createdAt,
        invite: invites.label,
        code: invites.code,
      })
      .from(users)
      .leftJoin(invites, eq(invites.id, users.inviteId))
      .where(where)
      .orderBy(desc(users.createdAt));
    const stats = await this.purchases.stats(rows.map(r => r.id));
    return rows.map(({code, invite, ...r}) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      stats: this.purchases.statsOf(stats, r.id),
      invite: code ? invite || 'Invite link' : null,
    }));
  }

  @Get()
  list(): Promise<UserSummary[]> {
    return this.summaries();
  }

  @Get(':id')
  async get(@Param('id', Uuid) id: string): Promise<UserDetail> {
    const [u] = await this.summaries(eq(users.id, id));
    if (!u) throw new NotFoundException('No one with that link.');
    return {...u, purchases: await this.purchases.byUser(id)};
  }

  private async target(me: string, id: string) {
    if (me === id) throw new BadRequestException("You can't change your own account here.");
    const [u] = await this.db.select({role: users.role}).from(users).where(eq(users.id, id));
    if (!u) throw new NotFoundException();
    if (u.role === 'owner') throw new BadRequestException("The store owner can't be changed.");
    return u.role;
  }

  @Put(':id/scopes')
  @HttpCode(204)
  async setScopes(@UserId() me: string, @Param('id', Uuid) id: string, @ZodBody(SetScopes) body: SetScopes) {
    if ((await this.target(me, id)) !== 'customer') throw new BadRequestException('Admins already have every permission.');
    await this.db
      .update(users)
      .set({scopes: [...new Set(body.scopes)]})
      .where(eq(users.id, id));
  }

  @Owner()
  @Put(':id/role')
  @HttpCode(204)
  async setRole(@UserId() me: string, @Param('id', Uuid) id: string, @ZodBody(SetRole) body: SetRole) {
    await this.target(me, id);
    await this.db.update(users).set({role: body.role}).where(eq(users.id, id));
  }

  @Owner()
  @Delete(':id')
  @HttpCode(204)
  async remove(@UserId() me: string, @Param('id', Uuid) id: string) {
    await this.target(me, id);
    await this.db.delete(users).where(eq(users.id, id));
  }
}
