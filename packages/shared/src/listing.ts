import {z} from 'zod';

export const LISTING_STATUSES = ['available', 'reserved', 'sold', 'hidden'] as const;
export const ListingStatus = z.enum(LISTING_STATUSES);
export type ListingStatus = z.infer<typeof ListingStatus>;

const text = (max: number) => z.string().trim().max(max).default('');

export const ListingInput = z.object({
  brand: z.string().trim().min(1, 'Add a brand.').max(60),
  model: z.string().trim().min(1, 'Add a model.').max(120),
  factory: text(60),
  version: text(60),
  price: z.number({invalid_type_error: 'Add a price.'}).nonnegative().max(10_000_000),
  notes: text(4000),
  status: ListingStatus.default('available'),
});
export type ListingInput = z.input<typeof ListingInput>;

export const PhotoOrder = z.object({ids: z.array(z.string().uuid()).max(40)});
export type PhotoOrder = z.infer<typeof PhotoOrder>;

export type Photo = {id: string; width: number; height: number};

export type Hold = {until: string; mine: boolean; holder?: string};

export type Listing = {
  id: string;
  brand: string;
  model: string;
  factory: string;
  version: string;
  price: number;
  notes: string;
  status: ListingStatus;
  photos: Photo[];
  hold: Hold | null;
  purchase: string | null;
  createdAt: string;
  updatedAt: string;
};

export const PHOTO_TYPES = ['image/webp', 'image/jpeg', 'image/png', 'image/avif'] as const;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_PHOTOS = 24;
export const MAX_HOLDS = 3;

export const listingTitle = (l: Pick<Listing, 'brand' | 'model'>) => `${l.brand} ${l.model}`;
export const photoUrl = (id: string) => `/api/photos/${id}`;
export type ListingData = z.output<typeof ListingInput>;
