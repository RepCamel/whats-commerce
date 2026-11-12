import {store} from './session';
import type {Listing, ListingStatus} from '@wc/shared';

const formatters = new Map<string, Intl.NumberFormat>();

export function money(n: number, currency = store()?.currency ?? 'USD') {
  const key = `${currency}:${n % 1 === 0}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(undefined, {style: 'currency', currency, minimumFractionDigits: n % 1 === 0 ? 0 : 2});
    formatters.set(key, f);
  }
  return f.format(n);
}

export const STATUS_LABEL: Record<ListingStatus, string> = {available: 'Available', reserved: 'Reserved', sold: 'Sold', hidden: 'Hidden'};
export const STATUS_TONE = {available: 'ok', reserved: 'warn', sold: 'neutral', hidden: 'neutral'} as const;

export const specLine = (l: Pick<Listing, 'factory' | 'version'>) => [l.factory, l.version].filter(Boolean).join(' · ');

export const listingUrl = (id: string) => `${location.origin}/w/${id}`;

const JOINED = new Intl.DateTimeFormat(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
export const joined = (iso: string) => JOINED.format(new Date(iso));
