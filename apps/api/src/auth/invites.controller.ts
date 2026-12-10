import {Staff} from './roles';
import {InvitesService} from './invites.service';
import {toMe, UsersService} from './users.service';
import {Public, UserId, ZodBody} from '@ex-operato/api-kit';
import {InviteInput, type Invite, type InviteData, type InvitePreview, type Me} from '@wc/shared';
import {Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, UnauthorizedException} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});

@Controller('invites')
export class InvitesController {
  constructor(
    private invites: InvitesService,
    private users: UsersService,
  ) {}

  @Staff()
  @Get()
  list(): Promise<Invite[]> {
    return this.invites.list();
  }

  @Staff()
  @Post()
  create(@UserId() me: string, @ZodBody(InviteInput) body: InviteData): Promise<Invite> {
    return this.invites.create(body, me);
  }

  @Staff()
  @Delete(':id')
  @HttpCode(204)
  async revoke(@Param('id', Uuid) id: string) {
    await this.invites.revoke(id);
  }

  @Public()
  @Get('code/:code')
  preview(@Param('code') code: string): Promise<InvitePreview> {
    return this.invites.preview(code.slice(0, 64));
  }

  @Post('code/:code/accept')
  @HttpCode(200)
  async accept(@UserId() me: string, @Param('code') code: string): Promise<Me> {
    await this.invites.accept(me, code.slice(0, 64));
    const u = await this.users.byId(me);
    if (!u) throw new UnauthorizedException();
    return toMe(u);
  }
}
