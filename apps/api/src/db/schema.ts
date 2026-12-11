import {sql} from 'drizzle-orm';
import {LISTING_KINDS, type Scope, type Specs} from '@wc/shared';
import {
  type AnyPgColumn,
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const at = (name: string) => timestamp(name, {withTimezone: true});
const bytea = customType<{data: Buffer; driverData: Buffer}>({dataType: () => 'bytea'});

export const roleEnum = pgEnum('role', ['owner', 'admin', 'customer']);
export const kindEnum = pgEnum('listing_kind', LISTING_KINDS);
export const statusEnum = pgEnum('listing_status', ['available', 'reserved', 'sold', 'hidden']);
export const policyEnum = pgEnum('reservation_policy', ['off', 'everyone', 'approved']);
export const signupEnum = pgEnum('signup_policy', ['open', 'invite']);
export const outcomeEnum = pgEnum('purchase_outcome', ['pending', 'completed', 'backed_out', 'dismissed']);

export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  installed: boolean('installed').notNull().default(false),
  name: text('name').notNull().default(''),
  tagline: text('tagline').notNull().default(''),
  whatsapp: text('whatsapp').notNull().default(''),
  currency: text('currency').notNull().default('USD'),
  signup: signupEnum('signup').notNull().default('open'),
  private: boolean('private').notNull().default(false),
  reservations: policyEnum('reservations').notNull().default('off'),
  holdMinutes: integer('hold_minutes').notNull().default(10),
  installedAt: at('installed_at'),
  updatedAt: at('updated_at').notNull().defaultNow(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    username: text('username').notNull(),
    passwordHash: text('password_hash').notNull(),
    role: roleEnum('role').notNull().default('customer'),
    inviteId: uuid('invite_id').references((): AnyPgColumn => invites.id, {onDelete: 'set null'}),
    scopes: text('scopes')
      .array()
      .$type<Scope[]>()
      .notNull()
      .default(sql`'{}'::text[]`),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  t => [uniqueIndex('users_username_lower_idx').on(sql`lower(${t.username})`)],
);

export const listings = pgTable(
  'listings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kind: kindEnum('kind').notNull().default('watch'),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    factory: text('factory').notNull().default(''),
    version: text('version').notNull().default(''),
    priceCents: integer('price_cents').notNull(),
    notes: text('notes').notNull().default(''),
    specs: jsonb('specs').$type<Specs>().notNull().default({}),
    status: statusEnum('status').notNull().default('available'),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  t => [index('listings_created_idx').on(t.createdAt)],
);

export const photos = pgTable(
  'photos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => listings.id, {onDelete: 'cascade'}),
    position: integer('position').notNull().default(0),
    contentType: text('content_type').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    data: bytea('data').notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  t => [index('photos_listing_idx').on(t.listingId, t.position)],
);

export const saved = pgTable(
  'saved',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => listings.id, {onDelete: 'cascade'}),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  t => [primaryKey({columns: [t.userId, t.listingId]})],
);

export const holds = pgTable(
  'holds',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id')
      .notNull()
      .references(() => listings.id, {onDelete: 'cascade'}),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    createdAt: at('created_at').notNull().defaultNow(),
    expiresAt: at('expires_at').notNull(),
    releasedAt: at('released_at'),
  },
  t => [index('holds_listing_idx').on(t.listingId, t.expiresAt), index('holds_user_idx').on(t.userId, t.expiresAt)],
);

export const invites = pgTable(
  'invites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    label: text('label').notNull().default(''),
    trusted: boolean('trusted').notNull().default(false),
    maxUses: integer('max_uses'),
    uses: integer('uses').notNull().default(0),
    createdBy: uuid('created_by').references((): AnyPgColumn => users.id, {onDelete: 'set null'}),
    createdAt: at('created_at').notNull().defaultNow(),
    revokedAt: at('revoked_at'),
  },
  t => [uniqueIndex('invites_code_idx').on(t.code)],
);

export const purchases = pgTable(
  'purchases',
  {
    id: uuid('id').primaryKey(),
    listingId: uuid('listing_id').references(() => listings.id, {onDelete: 'set null'}),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, {onDelete: 'cascade'}),
    title: text('title').notNull(),
    priceCents: integer('price_cents').notNull(),
    held: boolean('held').notNull().default(false),
    outcome: outcomeEnum('outcome').notNull().default('pending'),
    note: text('note').notNull().default(''),
    createdAt: at('created_at').notNull().defaultNow(),
    resolvedAt: at('resolved_at'),
    resolvedBy: uuid('resolved_by').references((): AnyPgColumn => users.id, {onDelete: 'set null'}),
  },
  t => [index('purchases_user_idx').on(t.userId, t.createdAt), index('purchases_outcome_idx').on(t.outcome, t.createdAt)],
);

export type UserRow = typeof users.$inferSelect;
export type ListingRow = typeof listings.$inferSelect;
export type PurchaseRow = typeof purchases.$inferSelect;
export type InviteRow = typeof invites.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;
