import {z} from 'zod';

export const LISTING_STATUSES = ['available', 'reserved', 'sold', 'hidden'] as const;
export const ListingStatus = z.enum(LISTING_STATUSES);
export type ListingStatus = z.infer<typeof ListingStatus>;

const text = (max: number) => z.string().trim().max(max).default('');

export const LISTING_KINDS = ['watch', 'jewelry', 'handbag', 'other'] as const;
export const ListingKind = z.enum(LISTING_KINDS);
export type ListingKind = z.infer<typeof ListingKind>;
export const KIND_LABEL: Record<ListingKind, string> = {watch: 'Watch', jewelry: 'Jewelry', handbag: 'Handbag', other: 'Other'};
export const KIND_PLURAL: Record<ListingKind, string> = {watch: 'Watches', jewelry: 'Jewelry', handbag: 'Handbags', other: 'Other'};

export type SpecField = {
  key: string;
  label: string;
  input: 'text' | 'number' | 'select';
  unit?: string;
  options?: readonly string[];
  placeholder?: string;
  summary?: boolean;
};

export type SpecGroup = {label: string; open?: boolean; fields: readonly SpecField[]};

const CONDITION: SpecField = {
  key: 'condition',
  label: 'Condition',
  input: 'select',
  options: ['New', 'Unworn', 'Excellent', 'Very Good', 'Good', 'Fair'],
  summary: true,
};

const METALS = ['Yellow Gold', 'White Gold', 'Rose Gold', 'Platinum', 'Sterling Silver', 'Stainless Steel', 'Titanium', 'Other'];

export const KIND_GROUPS: Record<ListingKind, readonly SpecGroup[]> = {
  watch: [
    {
      label: 'Essentials',
      open: true,
      fields: [
        {key: 'reference', label: 'Reference', input: 'text', placeholder: '126610LN'},
        {key: 'caseSize', label: 'Case Size', input: 'number', unit: 'mm', placeholder: '41', summary: true},
        CONDITION,
        {key: 'set', label: 'Box & Papers', input: 'select', options: ['Full Set', 'Box Only', 'Papers Only', 'Watch Only'], summary: true},
        {key: 'year', label: 'Year', input: 'number', placeholder: '2023'},
      ],
    },
    {
      label: 'Case & Dial',
      fields: [
        {
          key: 'caseMaterial',
          label: 'Case',
          input: 'select',
          options: [
            'Stainless Steel',
            'Titanium',
            'Yellow Gold',
            'White Gold',
            'Rose Gold',
            'Two-Tone',
            'Platinum',
            'Ceramic',
            'Bronze',
            'Carbon',
            'Other',
          ],
        },
        {key: 'dial', label: 'Dial', input: 'text', placeholder: 'Black'},
        {key: 'bezel', label: 'Bezel', input: 'text', placeholder: 'Black ceramic'},
        {key: 'crystal', label: 'Crystal', input: 'select', options: ['Sapphire', 'Mineral', 'Acrylic']},
        {key: 'thickness', label: 'Thickness', input: 'number', unit: 'mm', placeholder: '12.5'},
        {key: 'lugWidth', label: 'Lug Width', input: 'number', unit: 'mm', placeholder: '21'},
        {key: 'waterResistance', label: 'Water Resistance', input: 'number', unit: 'm', placeholder: '300'},
      ],
    },
    {
      label: 'Movement',
      fields: [
        {key: 'movement', label: 'Movement', input: 'select', options: ['Automatic', 'Hand-Wound', 'Quartz', 'Solar', 'Spring Drive']},
        {key: 'caliber', label: 'Caliber', input: 'text', placeholder: '3235'},
        {key: 'powerReserve', label: 'Power Reserve', input: 'number', unit: 'h', placeholder: '70'},
      ],
    },
    {
      label: 'Bracelet',
      fields: [{key: 'bracelet', label: 'Bracelet / Strap', input: 'text', placeholder: 'Oyster'}],
    },
  ],
  jewelry: [
    {
      label: 'Essentials',
      open: true,
      fields: [
        {
          key: 'piece',
          label: 'Piece',
          input: 'select',
          options: ['Ring', 'Necklace', 'Bracelet', 'Earrings', 'Pendant', 'Brooch', 'Cufflinks', 'Other'],
          summary: true,
        },
        {key: 'metal', label: 'Metal', input: 'select', options: METALS, summary: true},
        CONDITION,
        {key: 'set', label: 'Box & Papers', input: 'select', options: ['Full Set', 'Box Only', 'Papers Only', 'None']},
      ],
    },
    {
      label: 'Metal & Stones',
      fields: [
        {key: 'purity', label: 'Purity', input: 'select', options: ['10K', '14K', '18K', '22K', '24K', '925 Silver', '950 Platinum']},
        {key: 'stones', label: 'Stones', input: 'text', placeholder: 'Diamond'},
        {key: 'caratWeight', label: 'Carat Weight', input: 'number', unit: 'ct', placeholder: '1.5'},
        {key: 'clarity', label: 'Clarity / Color', input: 'text', placeholder: 'VS1 / F'},
      ],
    },
    {
      label: 'Size',
      fields: [
        {key: 'ringSize', label: 'Ring Size', input: 'text', placeholder: '7 / 54'},
        {key: 'length', label: 'Length', input: 'number', unit: 'cm', placeholder: '45'},
        {key: 'weight', label: 'Weight', input: 'number', unit: 'g', placeholder: '12'},
      ],
    },
  ],
  handbag: [
    {
      label: 'Essentials',
      open: true,
      fields: [
        {
          key: 'style',
          label: 'Style',
          input: 'select',
          options: ['Tote', 'Shoulder', 'Crossbody', 'Top Handle', 'Clutch', 'Backpack', 'Belt Bag', 'Wallet', 'Other'],
        },
        {key: 'size', label: 'Size', input: 'text', placeholder: '25 / PM / Medium', summary: true},
        {key: 'color', label: 'Color', input: 'text', placeholder: 'Black', summary: true},
        CONDITION,
        {key: 'includes', label: 'Includes', input: 'text', placeholder: 'Box, dust bag, receipt'},
      ],
    },
    {
      label: 'Materials',
      fields: [
        {key: 'material', label: 'Material', input: 'select', options: ['Leather', 'Canvas', 'Exotic', 'Suede', 'Nylon', 'Fabric', 'Other']},
        {key: 'leather', label: 'Leather / Finish', input: 'text', placeholder: 'Togo'},
        {key: 'hardware', label: 'Hardware', input: 'select', options: ['Gold', 'Silver / Palladium', 'Rose Gold', 'Ruthenium', 'Black', 'Other']},
      ],
    },
    {
      label: 'Dimensions',
      fields: [
        {key: 'width', label: 'Width', input: 'number', unit: 'cm', placeholder: '25'},
        {key: 'height', label: 'Height', input: 'number', unit: 'cm', placeholder: '20'},
        {key: 'depth', label: 'Depth', input: 'number', unit: 'cm', placeholder: '13'},
        {key: 'drop', label: 'Strap Drop', input: 'number', unit: 'cm', placeholder: '50'},
      ],
    },
    {
      label: 'Authenticity',
      fields: [{key: 'serial', label: 'Date Code / Serial', input: 'text', placeholder: 'Optional'}],
    },
  ],
  other: [{label: 'Essentials', open: true, fields: [CONDITION]}],
};

export const kindFields = (kind: ListingKind) => KIND_GROUPS[kind].flatMap(g => g.fields);

export const hasFactory = (kind: ListingKind) => kind !== 'other';

export type Specs = Record<string, string>;

export const ListingInput = z
  .object({
    kind: ListingKind.default('watch'),
    brand: z.string().trim().min(1, 'Add a brand.').max(60),
    model: z.string().trim().min(1, 'Add a model.').max(120),
    factory: text(60),
    version: text(60),
    price: z.number({invalid_type_error: 'Add a price.'}).nonnegative().max(10_000_000),
    notes: text(4000),
    status: ListingStatus.default('available'),
    specs: z.record(z.string(), z.string().trim().max(120)).default({}),
  })
  .transform(({specs, ...l}, ctx) => {
    const kept: Specs = {};
    for (const f of kindFields(l.kind)) {
      const v = specs[f.key];
      if (!v) continue;
      if (f.input === 'number' && !/^\d{1,6}(\.\d{1,2})?$/.test(v)) {
        ctx.addIssue({code: 'custom', path: ['specs', f.key], message: `${f.label} should be a number.`});
        return z.NEVER;
      }
      if (f.input === 'select' && !f.options?.includes(v)) continue;
      kept[f.key] = v;
    }
    return hasFactory(l.kind) ? {...l, specs: kept} : {...l, factory: '', version: '', specs: kept};
  });
export type ListingInput = z.input<typeof ListingInput>;

export const PhotoOrder = z.object({ids: z.array(z.string().uuid()).max(40)});
export type PhotoOrder = z.infer<typeof PhotoOrder>;

export type Photo = {id: string; width: number; height: number};

export type Hold = {until: string; mine: boolean; holder?: string};

export type Listing = {
  id: string;
  kind: ListingKind;
  brand: string;
  model: string;
  factory: string;
  version: string;
  price: number;
  notes: string;
  specs: Specs;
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

export const specValue = (f: SpecField, v: string) => (f.unit ? `${v}${f.unit === 'h' ? '' : ' '}${f.unit}` : v);

export const specRows = (l: Pick<Listing, 'kind' | 'specs'>) =>
  kindFields(l.kind)
    .filter(f => l.specs[f.key])
    .map(f => ({key: f.key, label: f.label, value: specValue(f, l.specs[f.key])}));

export const specLine = (l: Pick<Listing, 'kind' | 'specs' | 'factory' | 'version'>) =>
  [
    l.factory,
    l.version,
    ...kindFields(l.kind)
      .filter(f => f.summary && l.specs[f.key])
      .map(f => specValue(f, l.specs[f.key])),
  ]
    .filter(Boolean)
    .join(' · ');
