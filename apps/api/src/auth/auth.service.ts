import {eq} from 'drizzle-orm';
import {users} from '../db/schema';
import {Throttle} from './throttle';
import {DB, type Db} from '../db/db';
import {TokenService} from '@ex-operato/api-kit';
import {InvitesService} from './invites.service';
import {toMe, UsersService} from './users.service';
import {hashPassword, verifyPassword} from './password';
import type {Credentials, Register, Role, Scope, Session, SignupPolicy} from '@wc/shared';
import {ConflictException, ForbiddenException, Inject, Injectable, UnauthorizedException} from '@nestjs/common';

const isUniqueViolation = (e: unknown) => (e as {code?: string})?.code === '23505';

@Injectable()
export class AuthService {
  private throttle = new Throttle();
  private signups = new Throttle();

  constructor(
    @Inject(DB) private db: Db,
    private tokens: TokenService,
    private users: UsersService,
    private invites: InvitesService,
  ) {}

  async session(id: string): Promise<Session> {
    const user = await this.users.byId(id);
    if (!user) throw new UnauthorizedException();
    return {token: await this.tokens.issue(user.id), user: toMe(user)};
  }

  async create(db: Pick<Db, 'insert'>, creds: Credentials, role: Role, extra: {inviteId?: string; scopes?: Scope[]} = {}): Promise<string> {
    try {
      const [u] = await db
        .insert(users)
        .values({username: creds.username, passwordHash: await hashPassword(creds.password), role, ...extra})
        .returning({id: users.id});
      return u.id;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('That username is taken.');
      throw e;
    }
  }

  async register(body: Register, signup: SignupPolicy, ip: string): Promise<Session> {
    if (signup === 'invite' && !body.invite) throw new ForbiddenException('You need an invite link to join this store.');
    const key = `signup:${ip}`;
    this.signups.check(key);
    this.signups.fail(key);
    const id = await this.db.transaction(async tx => {
      const invite = body.invite ? await this.invites.claim(tx, body.invite) : undefined;
      return this.create(tx, body, 'customer', invite ? {inviteId: invite.id, scopes: invite.trusted ? ['canReserve'] : []} : {});
    });
    return this.session(id);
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
