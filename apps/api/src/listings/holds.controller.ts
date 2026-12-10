import {isStaff} from '@wc/shared';
import type {Listing} from '@wc/shared';
import {UserId} from '@ex-operato/api-kit';
import {HoldsService} from './holds.service';
import {UsersService} from '../auth/users.service';
import {ListingsService} from './listings.service';
import {Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, UnauthorizedException} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});

@Controller()
export class HoldsController {
  constructor(
    private holds: HoldsService,
    private listings: ListingsService,
    private users: UsersService,
  ) {}

  private async who(id: string) {
    const role = await this.users.role(id);
    if (!role) throw new UnauthorizedException();
    return {id, staff: isStaff(role)};
  }

  @Get('holds')
  mine(@UserId() me: string): Promise<Listing[]> {
    return this.listings.held(me);
  }

  @Post('listings/:id/hold')
  @HttpCode(200)
  async place(@UserId() me: string, @Param('id', Uuid) id: string): Promise<Listing> {
    await this.holds.place(id, me);
    return this.listings.get(id, await this.who(me));
  }

  @Delete('listings/:id/hold')
  async release(@UserId() me: string, @Param('id', Uuid) id: string): Promise<Listing> {
    const who = await this.who(me);
    await this.holds.release(id, who);
    return this.listings.get(id, who);
  }
}
