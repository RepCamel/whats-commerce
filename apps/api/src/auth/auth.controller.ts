import {z} from 'zod';
import type {Request} from 'express';
import {AuthService} from './auth.service';
import {SiteService} from '../site/site.service';
import {toMe, UsersService} from './users.service';
import {Public, UserId, ZodBody} from '@ex-operato/api-kit';
import {Credentials, type Me, type Session} from '@wc/shared';
import {Controller, ForbiddenException, Get, HttpCode, Post, Put, Req, UnauthorizedException} from '@nestjs/common';

const ChangePassword = z.object({current: z.string().min(1), next: Credentials.shape.password});

@Controller('auth')
export class AuthController {
  constructor(
    private auth: AuthService,
    private users: UsersService,
    private site: SiteService,
  ) {}

  @Public()
  @Post('register')
  async register(@ZodBody(Credentials) body: Credentials): Promise<Session> {
    const s = await this.site.settings();
    if (!s.installed) throw new ForbiddenException('This store has not been set up yet.');
    if (!s.registration) throw new ForbiddenException('Sign-ups are closed.');
    return this.auth.register(body);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(
    @ZodBody(z.object({username: z.string().trim().min(1), password: z.string().min(1)})) body: Credentials,
    @Req() req: Request,
  ): Promise<Session> {
    return this.auth.login(body, req.ip ?? '');
  }

  @Get('me')
  async me(@UserId() id: string): Promise<Me> {
    const user = await this.users.byId(id);
    if (!user) throw new UnauthorizedException();
    return toMe(user);
  }

  @Put('password')
  @HttpCode(204)
  async password(@UserId() id: string, @ZodBody(ChangePassword) body: z.infer<typeof ChangePassword>) {
    await this.auth.changePassword(id, body.current, body.next);
  }
}
