import {z} from 'zod';
import {AuthService} from './auth.service';
import type {Request, Response} from 'express';
import {SiteService} from '../site/site.service';
import {toMe, UsersService} from './users.service';
import {clearPhotoCookie, setPhotoCookie} from './cookie';
import {Credentials, Register, type Me, type Session} from '@wc/shared';
import {bearerToken, Public, UserId, ZodBody} from '@ex-operato/api-kit';
import {Controller, ForbiddenException, Get, HttpCode, Post, Put, Req, Res, UnauthorizedException} from '@nestjs/common';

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
  async register(@ZodBody(Register) body: Register, @Req() req: Request, @Res({passthrough: true}) res: Response): Promise<Session> {
    const s = await this.site.settings();
    if (!s.installed) throw new ForbiddenException('This store has not been set up yet.');
    const session = await this.auth.register(body, s.signup, req.ip ?? '');
    setPhotoCookie(req, res, session.token);
    return session;
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(
    @ZodBody(z.object({username: z.string().trim().min(1), password: z.string().min(1)})) body: Credentials,
    @Req() req: Request,
    @Res({passthrough: true}) res: Response,
  ): Promise<Session> {
    const session = await this.auth.login(body, req.ip ?? '');
    setPhotoCookie(req, res, session.token);
    return session;
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  logout(@Res({passthrough: true}) res: Response) {
    clearPhotoCookie(res);
  }

  @Get('me')
  async me(@UserId() id: string, @Req() req: Request, @Res({passthrough: true}) res: Response): Promise<Me> {
    const user = await this.users.byId(id);
    if (!user) throw new UnauthorizedException();
    const token = bearerToken(req.headers.authorization);
    if (token) setPhotoCookie(req, res, token);
    return toMe(user);
  }

  @Put('password')
  @HttpCode(204)
  async password(@UserId() id: string, @ZodBody(ChangePassword) body: z.infer<typeof ChangePassword>) {
    await this.auth.changePassword(id, body.current, body.next);
  }
}
