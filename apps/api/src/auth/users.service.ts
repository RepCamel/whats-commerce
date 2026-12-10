import {eq, sql} from 'drizzle-orm';
import {DB, type Db} from '../db/db';
import type {Me, Role} from '@wc/shared';
import {users, type UserRow} from '../db/schema';
import {Inject, Injectable} from '@nestjs/common';

export const toMe = (u: UserRow): Me => ({id: u.id, username: u.username, role: u.role, scopes: u.scopes});

@Injectable()
export class UsersService {
  constructor(@Inject(DB) private db: Db) {}

  async byId(id: string): Promise<UserRow | undefined> {
    const [u] = await this.db.select().from(users).where(eq(users.id, id));
    return u;
  }

  async byUsername(username: string): Promise<UserRow | undefined> {
    const [u] = await this.db
      .select()
      .from(users)
      .where(sql`lower(${users.username}) = lower(${username})`);
    return u;
  }

  async role(id: string): Promise<Role | undefined> {
    const [u] = await this.db.select({role: users.role}).from(users).where(eq(users.id, id));
    return u?.role;
  }
}
