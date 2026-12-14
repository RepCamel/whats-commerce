import {activeHold} from './holds';
import {sniffImage} from './image';
import {DB, type Db} from '../db/db';
import type {Who} from '../auth/roles';
import {PurchasesService} from '../purchases/purchases.service';
import {and, asc, desc, eq, inArray, ne, sql} from 'drizzle-orm';
import {holds, listings, photos, saved, users, type ListingRow} from '../db/schema';
import {BadRequestException, Inject, Injectable, NotFoundException} from '@nestjs/common';
import {MAX_PHOTO_BYTES, MAX_PHOTOS, type Hold, type Listing, type ListingData, type Photo} from '@wc/shared';

const STAFF: Who = {id: '', staff: true};

const photoCols = {id: photos.id, width: photos.width, height: photos.height, listingId: photos.listingId};

const toListing = (l: ListingRow, ps: Photo[], hold: Hold | null = null): Listing => ({
  id: l.id,
  kind: l.kind,
  brand: l.brand,
  model: l.model,
  factory: l.factory,
  version: l.version,
  price: l.priceCents / 100,
  notes: l.notes,
  specs: l.specs,
  badges: l.badges,
  status: l.status,
  photos: ps,
  hold: l.status === 'available' ? hold : null,
  purchase: null,
  createdAt: l.createdAt.toISOString(),
  updatedAt: l.updatedAt.toISOString(),
});

const columns = (input: ListingData) => ({
  kind: input.kind,
  brand: input.brand,
  model: input.model,
  factory: input.factory,
  version: input.version,
  priceCents: Math.round(input.price * 100),
  notes: input.notes,
  specs: input.specs,
  badges: input.badges,
  status: input.status,
});

@Injectable()
export class ListingsService {
  constructor(
    @Inject(DB) private db: Db,
    private purchases: PurchasesService,
  ) {}

  private async hydrate(rows: ListingRow[], who: Who): Promise<Listing[]> {
    if (rows.length === 0) return [];
    const ids = rows.map(r => r.id);
    const [ps, hs, mine] = await Promise.all([
      this.db.select(photoCols).from(photos).where(inArray(photos.listingId, ids)).orderBy(asc(photos.position), asc(photos.createdAt)),
      this.db
        .select({listingId: holds.listingId, userId: holds.userId, expiresAt: holds.expiresAt, username: users.username})
        .from(holds)
        .innerJoin(users, eq(users.id, holds.userId))
        .where(and(inArray(holds.listingId, ids), activeHold)),
      who && !who.staff ? this.purchases.pendingFor(who.id, ids) : new Map<string, string>(),
    ]);
    const by = new Map<string, Photo[]>();
    for (const {listingId, ...p} of ps) by.set(listingId, [...(by.get(listingId) ?? []), p]);
    const held = new Map<string, Hold>(
      hs.map(h => [h.listingId, {until: h.expiresAt.toISOString(), mine: h.userId === who?.id, ...(who?.staff ? {holder: h.username} : {})}]),
    );
    return rows.map(r => ({...toListing(r, by.get(r.id) ?? [], held.get(r.id)), purchase: mine.get(r.id) ?? null}));
  }

  async list(who: Who, includeHidden: boolean): Promise<Listing[]> {
    const rows = await this.db
      .select()
      .from(listings)
      .where(includeHidden ? undefined : ne(listings.status, 'hidden'))
      .orderBy(sql`${listings.status} = 'sold'`, desc(listings.createdAt));
    return this.hydrate(rows, who);
  }

  async saved(userId: string): Promise<Listing[]> {
    const rows = await this.db
      .select({l: listings})
      .from(saved)
      .innerJoin(listings, eq(listings.id, saved.listingId))
      .where(and(eq(saved.userId, userId), ne(listings.status, 'hidden')))
      .orderBy(desc(saved.createdAt));
    return this.hydrate(
      rows.map(r => r.l),
      {id: userId, staff: false},
    );
  }

  async held(userId: string): Promise<Listing[]> {
    const rows = await this.db
      .select({l: listings})
      .from(holds)
      .innerJoin(listings, eq(listings.id, holds.listingId))
      .where(and(eq(holds.userId, userId), activeHold, eq(listings.status, 'available')))
      .orderBy(asc(holds.expiresAt));
    return this.hydrate(
      rows.map(r => r.l),
      {id: userId, staff: false},
    );
  }

  async get(id: string, who: Who): Promise<Listing> {
    const [row] = await this.db.select().from(listings).where(eq(listings.id, id));
    if (!row || (row.status === 'hidden' && !who?.staff)) throw new NotFoundException('This listing is no longer available.');
    const [l] = await this.hydrate([row], who);
    return l;
  }

  async create(input: ListingData): Promise<Listing> {
    const [row] = await this.db.insert(listings).values(columns(input)).returning();
    return toListing(row, []);
  }

  async update(id: string, input: ListingData, who: Who): Promise<Listing> {
    await this.db.transaction(async tx => {
      const [row] = await tx
        .update(listings)
        .set({...columns(input), updatedAt: new Date()})
        .where(eq(listings.id, id))
        .returning({id: listings.id});
      if (!row) throw new NotFoundException();
      if (input.status !== 'available') {
        await tx
          .update(holds)
          .set({releasedAt: new Date()})
          .where(and(eq(holds.listingId, id), activeHold));
      }
    });
    return this.get(id, who);
  }

  async remove(id: string) {
    await this.db.delete(listings).where(eq(listings.id, id));
  }

  async addPhoto(listingId: string, data: unknown, width: number, height: number): Promise<Photo> {
    if (!Buffer.isBuffer(data) || data.length === 0) throw new BadRequestException('Upload a JPEG, PNG, WebP or AVIF image.');
    if (data.length > MAX_PHOTO_BYTES) throw new BadRequestException('That photo is too large.');
    const contentType = sniffImage(data);
    if (!contentType) throw new BadRequestException('Upload a JPEG, PNG, WebP or AVIF image.');
    await this.get(listingId, STAFF);
    return this.db.transaction(async tx => {
      await tx.execute(sql`select 1 from ${listings} where ${listings.id} = ${listingId} for update`);
      const [{count, next}] = await tx
        .select({count: sql<number>`count(*)::int`, next: sql<number>`coalesce(max(${photos.position}) + 1, 0)::int`})
        .from(photos)
        .where(eq(photos.listingId, listingId));
      if (count >= MAX_PHOTOS) throw new BadRequestException(`A listing can have up to ${MAX_PHOTOS} photos.`);
      const [p] = await tx
        .insert(photos)
        .values({listingId, position: next, contentType, width, height, data})
        .returning({id: photos.id, width: photos.width, height: photos.height});
      await tx.update(listings).set({updatedAt: new Date()}).where(eq(listings.id, listingId));
      return p;
    });
  }

  async removePhoto(listingId: string, photoId: string) {
    await this.db.delete(photos).where(and(eq(photos.id, photoId), eq(photos.listingId, listingId)));
    await this.db.update(listings).set({updatedAt: new Date()}).where(eq(listings.id, listingId));
  }

  async reorder(listingId: string, ids: string[], who: Who): Promise<Listing> {
    await this.db.transaction(async tx => {
      for (const [position, id] of ids.entries()) {
        await tx
          .update(photos)
          .set({position})
          .where(and(eq(photos.id, id), eq(photos.listingId, listingId)));
      }
      await tx.update(listings).set({updatedAt: new Date()}).where(eq(listings.id, listingId));
    });
    return this.get(listingId, who);
  }

  async photo(id: string) {
    const [p] = await this.db.select({data: photos.data, contentType: photos.contentType}).from(photos).where(eq(photos.id, id));
    return p;
  }
}
