import {saved} from '../db/schema';
import {and, eq} from 'drizzle-orm';
import {DB, type Db} from '../db/db';
import type {Listing} from '@wc/shared';
import {UserId} from '@ex-operato/api-kit';
import {ListingsService} from './listings.service';
import {Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Put} from '@nestjs/common';

const Uuid = new ParseUUIDPipe({version: '4'});

@Controller('saved')
export class SavedController {
  constructor(
    @Inject(DB) private db: Db,
    private listings: ListingsService,
  ) {}

  @Get()
  list(@UserId() userId: string): Promise<Listing[]> {
    return this.listings.saved(userId);
  }

  @Put(':id')
  @HttpCode(204)
  async save(@UserId() userId: string, @Param('id', Uuid) listingId: string) {
    await this.listings.get(listingId, undefined);
    await this.db.insert(saved).values({userId, listingId}).onConflictDoNothing();
  }

  @Delete(':id')
  @HttpCode(204)
  async unsave(@UserId() userId: string, @Param('id', Uuid) listingId: string) {
    await this.db.delete(saved).where(and(eq(saved.userId, userId), eq(saved.listingId, listingId)));
  }
}
