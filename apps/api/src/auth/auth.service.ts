import {eq} from 'drizzle-orm';
import {users} from '../db/schema';
import {Throttle} from './throttle';
import {DB, type Db} from '../db/db';
import {TokenService} from '@ex-operato/api-kit';
import {toMe, UsersService} from './users.service';
import {hashPassword, verifyPassword} from './password';
import type {Credentials, Role, Session} from '@wc/shared';
import {ConflictException, Inject, Injectable, UnauthorizedException} from '@nestjs/common';

const isUniqueViolation = (e: unknown) => (e as {code?: string})?.code === '23505';

@Injectable()
export class AuthService {
  private throttle = new Throttle();

  constructor(
    @Inject(DB) private db: Db,
    private tokens: TokenService,
    private users: UsersService,
  ) {}

  async session(id: string): Promise<Session> {
    const user = await this.users.byId(id);
    if (!user) throw new UnauthorizedException();
    return {token: await this.tokens.issue(user.id), user: toMe(user)};
  }

  async create(db: Pick<Db, 'insert'>, creds: Credentials, role: Role): Promise<string> {
    try {
      const [u] = await db
        .insert(users)
        .values({username: creds.username, passwordHash: await hashPassword(creds.password), role})
        .returning({id: users.id});
      return u.id;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('That username is taken.');
      throw e;
    }
  }

  async register(creds: Credentials): Promise<Session> {
    return this.session(await this.create(this.db, creds, 'customer'));
  }

  async login(creds: Credentials, ip: string): Promise<Session> {
    const key = `${ip}:${creds.username.toLowerCase()}`;
    this.throttle.check(key);
    const user = await this.users.byUsername(creds.username);
    if (!(await verifyPassword(creds.password, user?.passwordHash))) {
      this.throttle.fail(key);
      throw new UnauthorizedException('Wrong username or password.');
    }
    this.throttle.clear(key);
    return this.session(user!.id);
  }

  async changePassword(id: string, current: string, next: string) {
    const user = await this.users.byId(id);
    if (!user || !(await verifyPassword(current, user.passwordHash))) throw new UnauthorizedException('Your current password is wrong.');
    await this.db
      .update(users)
      .set({passwordHash: await hashPassword(next)})
      .where(eq(users.id, id));
  }
}
