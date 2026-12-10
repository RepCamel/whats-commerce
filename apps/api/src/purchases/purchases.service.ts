import {DB, type Db} from '../db/db';
import {randomUUID} from 'node:crypto';
import {activeHold} from '../listings/holds';
import {and, asc, desc, eq, inArray, sql} from 'drizzle-orm';
import {holds, listings, photos, purchases, users, type PurchaseRow} from '../db/schema';
import {ConflictException, Inject, Injectable, NotFoundException, BadRequestException} from '@nestjs/common';
import {hasScope, listingTitle, MAX_PENDING_PURCHASES, type BuyerStats, type Purchase, type PurchaseOutcome, type ResolvePurchase} from '@wc/shared';

type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const EMPTY: BuyerStats = {completed: 0, backedOut: 0, pending: 0};

@Injectable()
export class PurchasesService {
  constructor(@Inject(DB) private db: Db) {}

  async stats(userIds: string[]): Promise<Map<string, BuyerStats>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.db
      .select({
        userId: purchases.userId,
        completed: sql<number>`(count(*) filter (where ${purchases.outcome} = 'completed'))::int`,
        backedOut: sql<number>`(count(*) filter (where ${purchases.outcome} = 'backed_out'))::int`,
        pending: sql<number>`(count(*) filter (where ${purchases.outcome} = 'pending'))::int`,
      })
      .from(purchases)
      .where(inArray(purchases.userId, userIds))
      .groupBy(purchases.userId);
    return new Map(rows.map(({userId, ...s}) => [userId, s]));
  }

  statsOf = (map: Map<string, BuyerStats>, id: string) => map.get(id) ?? EMPTY;

  private async present(rows: PurchaseRow[]): Promise<Purchase[]> {
    if (rows.length === 0) return [];
    const userIds = [...new Set(rows.map(r => r.userId))];
    const listingIds = [...new Set(rows.map(r => r.listingId).filter((id): id is string => !!id))];
    const [buyers, stats, covers] = await Promise.all([
      this.db.select({id: users.id, username: users.username, role: users.role, scopes: users.scopes}).from(users).where(inArray(users.id, userIds)),
      this.stats(userIds),
      listingIds.length
        ? this.db
            .selectDistinctOn([photos.listingId], {listingId: photos.listingId, id: photos.id})
            .from(photos)
            .where(inArray(photos.listingId, listingIds))
            .orderBy(photos.listingId, asc(photos.position), asc(photos.createdAt))
        : Promise.resolve([]),
    ]);
    const buyer = new Map(buyers.map(b => [b.id, b]));
    const cover = new Map(covers.map(c => [c.listingId, c.id]));
    return rows.map(r => {
      const b = buyer.get(r.userId)!;
      return {
        id: r.id,
        listingId: r.listingId,
        title: r.title,
        price: r.priceCents / 100,
        photoId: (r.listingId && cover.get(r.listingId)) || null,
        held: r.held,
        outcome: r.outcome,
        note: r.note,
        createdAt: r.createdAt.toISOString(),
        resolvedAt: r.resolvedAt?.toISOString() ?? null,
        buyer: {id: b.id, username: b.username, trusted: hasScope(b, 'canReserve'), stats: this.statsOf(stats, b.id)},
      };
    });
  }

  private async listing(tx: Tx | Db, listingId: string) {
    const [l] = await tx
      .select({brand: listings.brand, model: listings.model, priceCents: listings.priceCents, status: listings.status})
      .from(listings)
      .where(eq(listings.id, listingId));
    if (!l || l.status === 'hidden') throw new NotFoundException('This listing is no longer available.');
    return l;
  }

  private async capped(tx: Tx | Db, userId: string) {
    const [{count}] = await tx
      .select({count: sql<number>`count(*)::int`})
      .from(purchases)
      .where(and(eq(purchases.userId, userId), eq(purchases.outcome, 'pending')));
    if (count >= MAX_PENDING_PURCHASES) throw new ConflictException('You have a lot of open requests. Wait for the store to get back to you.');
  }

  async start(userId: string, id: string, listingId: string) {
    const [existing] = await this.db.select({userId: purchases.userId}).from(purchases).where(eq(purchases.id, id));
    if (existing) {
      if (existing.userId !== userId) throw new ConflictException();
      return;
    }
    const l = await this.listing(this.db, listingId);
    if (l.status === 'sold') throw new BadRequestException('This piece has sold.');
    await this.capped(this.db, userId);
    await this.db
      .insert(purchases)
      .values({id, listingId, userId, title: listingTitle(l), priceCents: l.priceCents})
      .onConflictDoNothing();
  }

  async openForHold(tx: Tx, userId: string, listingId: string) {
    const [pending] = await tx
      .select({id: purchases.id})
      .from(purchases)
      .where(and(eq(purchases.userId, userId), eq(purchases.listingId, listingId), eq(purchases.outcome, 'pending')))
      .orderBy(desc(purchases.createdAt))
      .limit(1);
    if (pending) {
      await tx.update(purchases).set({held: true}).where(eq(purchases.id, pending.id));
      return;
    }
    const l = await this.listing(tx, listingId);
    await this.capped(tx, userId);
    await tx.insert(purchases).values({id: randomUUID(), listingId, userId, title: listingTitle(l), priceCents: l.priceCents, held: true});
  }

  async pendingFor(userId: string, listingIds: string[]): Promise<Map<string, string>> {
    if (listingIds.length === 0) return new Map();
    const rows = await this.db
      .select({id: purchases.id, listingId: purchases.listingId})
      .from(purchases)
      .where(and(eq(purchases.userId, userId), inArray(purchases.listingId, listingIds), eq(purchases.outcome, 'pending')))
      .orderBy(asc(purchases.createdAt));
    return new Map(rows.map(r => [r.listingId!, r.id]));
  }

  async list(outcome?: PurchaseOutcome): Promise<Purchase[]> {
    const rows = await this.db
      .select()
      .from(purchases)
      .where(outcome ? eq(purchases.outcome, outcome) : undefined)
      .orderBy(desc(purchases.createdAt))
      .limit(300);
    return this.present(rows);
  }

  async byUser(userId: string): Promise<Purchase[]> {
    const rows = await this.db.select().from(purchases).where(eq(purchases.userId, userId)).orderBy(desc(purchases.createdAt)).limit(200);
    return this.present(rows);
  }

  async get(id: string): Promise<Purchase> {
    const rows = await this.db.select().from(purchases).where(eq(purchases.id, id));
    if (!rows[0]) throw new NotFoundException('No purchase with that link.');
    const [p] = await this.present(rows);
    return p;
  }

  async resolve(id: string, staffId: string, body: ResolvePurchase & {markSold: boolean}): Promise<Purchase> {
    await this.db.transaction(async tx => {
      const [p] = await tx
        .update(purchases)
        .set({
          outcome: body.outcome,
          ...(body.note !== undefined ? {note: body.note} : {}),
          resolvedAt: body.outcome === 'pending' ? null : new Date(),
          resolvedBy: body.outcome === 'pending' ? null : staffId,
        })
        .where(eq(purchases.id, id))
        .returning({listingId: purchases.listingId, userId: purchases.userId});
      if (!p) throw new NotFoundException('No purchase with that link.');
      if (!p.listingId || body.outcome === 'pending') return;
      if (body.outcome === 'completed' && body.markSold) {
        await tx.update(listings).set({status: 'sold', updatedAt: new Date()}).where(eq(listings.id, p.listingId));
        await tx
          .update(holds)
          .set({releasedAt: new Date()})
          .where(and(eq(holds.listingId, p.listingId), activeHold));
      } else if (body.outcome !== 'completed') {
        await tx
          .update(holds)
          .set({releasedAt: new Date()})
          .where(and(eq(holds.listingId, p.listingId), eq(holds.userId, p.userId), activeHold));
      }
    });
    return this.get(id);
  }
}
