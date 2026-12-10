import {users} from '../db/schema';
import {desc, eq} from 'drizzle-orm';
import {DB, type Db} from '../db/db';
import {Owner, Staff} from '../auth/roles';
import {UserId, ZodBody} from '@ex-operato/api-kit';
import {SetRole, SetScopes, type UserSummary} from '@wc/shared';
import {BadRequestException, Controller, Delete, Get, HttpCode, Inject, NotFoundException, Param, ParseUUIDPipe, Put} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});

@Staff()
@Controller('users')
export class UsersController {
  constructor(@Inject(DB) private db: Db) {}

  @Get()
  async list(): Promise<UserSummary[]> {
    const rows = await this.db
      .select({id: users.id, username: users.username, role: users.role, scopes: users.scopes, createdAt: users.createdAt})
      .from(users)
      .orderBy(desc(users.createdAt));
    return rows.map(r => ({...r, createdAt: r.createdAt.toISOString()}));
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
