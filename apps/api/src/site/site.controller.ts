import {Owner} from '../auth/roles';
import {SiteService} from './site.service';
import {Public, ZodBody} from '@ex-operato/api-kit';
import {Controller, Get, Post, Put} from '@nestjs/common';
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
  install(@ZodBody(InstallRequest) body: InstallData): Promise<Session> {
    return this.site.install(body);
  }

  @Owner()
  @Put('site')
  update(@ZodBody(SiteSettings) body: SiteSettings): Promise<Site> {
    return this.site.update(body);
  }
}
