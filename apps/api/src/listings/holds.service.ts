import {activeHold} from './holds';
import {DB, type Db} from '../db/db';
import type {Who} from '../auth/roles';
import {hasScope, MAX_HOLDS} from '@wc/shared';
import {SiteService} from '../site/site.service';
import {holds, listings, users} from '../db/schema';
import {and, eq, gt, isNull, lte, sql} from 'drizzle-orm';
import {PurchasesService} from '../purchases/purchases.service';
import {ConflictException, ForbiddenException, Inject, Injectable, NotFoundException, UnauthorizedException} from '@nestjs/common';

@Injectable()
export class HoldsService {
  constructor(
    @Inject(DB) private db: Db,
    private site: SiteService,
    private purchases: PurchasesService,
  ) {}

  async place(listingId: string, userId: string) {
    const s = await this.site.settings();
    if (s.reservations === 'off') throw new ForbiddenException('This store doesn’t take holds.');
    await this.db.transaction(async tx => {
      const [user] = await tx.select({role: users.role, scopes: users.scopes}).from(users).where(eq(users.id, userId)).for('update');
      if (!user) throw new UnauthorizedException();
      if (s.reservations === 'approved' && !hasScope(user, 'canReserve')) {
        throw new ForbiddenException('Holds are for approved buyers. Message the store to get approved.');
      }
      const [listing] = await tx.select({status: listings.status}).from(listings).where(eq(listings.id, listingId)).for('update');
      if (!listing || listing.status === 'hidden') throw new NotFoundException('This listing is no longer available.');
      if (listing.status !== 'available') throw new ConflictException('This piece can’t be held right now.');

      const [current] = await tx
        .select({userId: holds.userId})
        .from(holds)
        .where(and(eq(holds.listingId, listingId), activeHold));
      if (current?.userId === userId) return this.purchases.openForHold(tx, userId, listingId);
      if (current) throw new ConflictException('Another buyer is holding this piece right now.');

      const [{count}] = await tx
        .select({count: sql<number>`count(*)::int`})
        .from(holds)
        .where(and(eq(holds.userId, userId), activeHold));
      if (count >= MAX_HOLDS) throw new ConflictException(`You can hold up to ${MAX_HOLDS} pieces at a time.`);

      const [lapsed] = await tx
        .select({id: holds.id})
        .from(holds)
        .where(
          and(
            eq(holds.listingId, listingId),
            eq(holds.userId, userId),
            isNull(holds.releasedAt),
            lte(holds.expiresAt, sql`now()`),
            gt(holds.expiresAt, sql`now() - make_interval(mins => ${s.holdMinutes})`),
          ),
        );
      if (lapsed) throw new ConflictException('Your hold on this piece just ran out. Message the store, or try again a little later.');

      await tx.insert(holds).values({listingId, userId, expiresAt: sql`now() + make_interval(mins => ${s.holdMinutes})`});
      await this.purchases.openForHold(tx, userId, listingId);
    });
  }

  async release(listingId: string, who: NonNullable<Who>) {
    await this.db
      .update(holds)
      .set({releasedAt: new Date()})
      .where(and(eq(holds.listingId, listingId), activeHold, who.staff ? undefined : eq(holds.userId, who.id)));
  }
}
