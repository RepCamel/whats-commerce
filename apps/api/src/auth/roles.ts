import {Reflector} from '@nestjs/core';
import {UsersService} from './users.service';
import {isStaff, type Role} from '@wc/shared';
import {bearerToken, TokenService, type AuthenticatedRequest} from '@ex-operato/api-kit';
import {type CanActivate, type ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException} from '@nestjs/common';

export type Who = {id: string; staff: boolean} | undefined;

const MIN_ROLE = 'auth:min-role';

export const Staff = () => SetMetadata(MIN_ROLE, 'admin');
export const Owner = () => SetMetadata(MIN_ROLE, 'owner');

const allows = (min: 'admin' | 'owner', role: Role) => (min === 'owner' ? role === 'owner' : role !== 'customer');

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private users: UsersService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const min = this.reflector.getAllAndOverride<'admin' | 'owner' | undefined>(MIN_ROLE, [ctx.getHandler(), ctx.getClass()]);
    if (!min) return true;
    const {userId} = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!userId) throw new UnauthorizedException();
    const role = await this.users.role(userId);
    if (!role) throw new UnauthorizedException();
    if (!allows(min, role)) throw new ForbiddenException();
    return true;
  }
}

@Injectable()
export class Viewer {
  constructor(
    private tokens: TokenService,
    private users: UsersService,
  ) {}

  who(req: AuthenticatedRequest): Promise<Who> {
    return this.fromToken(bearerToken(req.headers.authorization));
  }

  async fromToken(token: string | undefined): Promise<Who> {
    if (!token) return undefined;
    const id = await this.tokens.verify(token).catch(() => undefined);
    const role = id ? await this.users.role(id) : undefined;
    return id && role ? {id, staff: isStaff(role)} : undefined;
  }
}
