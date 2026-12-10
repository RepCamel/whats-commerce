import {z} from 'zod';
import type {BuyerStats, UserSummary} from './auth';

export const PURCHASE_OUTCOMES = ['pending', 'completed', 'backed_out', 'dismissed'] as const;
export const PurchaseOutcome = z.enum(PURCHASE_OUTCOMES);
export type PurchaseOutcome = z.infer<typeof PurchaseOutcome>;

export const StartPurchase = z.object({id: z.string().uuid(), listingId: z.string().uuid()});
export type StartPurchase = z.infer<typeof StartPurchase>;

export const ResolvePurchase = z.object({
  outcome: PurchaseOutcome,
  note: z.string().trim().max(500).optional(),
  markSold: z.boolean().default(false),
});
export type ResolvePurchase = z.input<typeof ResolvePurchase>;

export type Buyer = {id: string; username: string; trusted: boolean; stats: BuyerStats};

export type Purchase = {
  id: string;
  listingId: string | null;
  title: string;
  price: number;
  photoId: string | null;
  held: boolean;
  outcome: PurchaseOutcome;
  note: string;
  createdAt: string;
  resolvedAt: string | null;
  buyer: Buyer;
};

export type UserDetail = UserSummary & {purchases: Purchase[]};

export const MAX_PENDING_PURCHASES = 20;
