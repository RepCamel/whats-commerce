import {Owner} from '../auth/roles';
import {SiteService} from './site.service';
import {setPhotoCookie} from '../auth/cookie';
import type {Request, Response} from 'express';
import {Public, ZodBody} from '@ex-operato/api-kit';
import {Controller, Get, Post, Put, Req, Res} from '@nestjs/common';
import {InstallRequest, SiteSettings, type InstallData, type Session, type Site} from '@wc/shared';

@Controller()
export class SiteController {
  constructor(private site: SiteService) {}

  @Public()
  @Get('site')
  get(): Promise<Site> {
    return this.site.site();
  }

  @Public()
  @Post('install')
  async install(@ZodBody(InstallRequest) body: InstallData, @Req() req: Request, @Res({passthrough: true}) res: Response): Promise<Session> {
    const session = await this.site.install(body);
    setPhotoCookie(req, res, session.token);
    return session;
  }

  @Owner()
  @Put('site')
  update(@ZodBody(SiteSettings) body: SiteSettings): Promise<Site> {
    return this.site.update(body);
  }
}
