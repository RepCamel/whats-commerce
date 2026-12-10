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

export type ListingState = ListingStatus | 'held';

export const stateOf = (l: Pick<Listing, 'status' | 'hold'>): ListingState => (l.status === 'available' && l.hold ? 'held' : l.status);

export const STATUS_LABEL: Record<ListingState, string> = {
  available: 'Available',
  held: 'On Hold',
  reserved: 'Reserved',
  sold: 'Sold',
  hidden: 'Hidden',
};
export const STATUS_TONE = {available: 'ok', held: 'warn', reserved: 'warn', sold: 'neutral', hidden: 'neutral'} as const;

export function holdLength(minutes: number) {
  if (minutes % 1440 === 0) return minutes === 1440 ? '24 Hours' : `${minutes / 1440} Days`;
  if (minutes % 60 === 0) return minutes === 60 ? '1 Hour' : `${minutes / 60} Hours`;
  return `${minutes} Minutes`;
}

export function timeLeft(until: string, now: number) {
  const s = Math.max(0, Math.round((Date.parse(until) - now) / 1000));
  if (s < 60) return `${s} sec left`;
  const m = Math.ceil(s / 60);
  if (m < 120) return `${m} min left`;
  return `${Math.round(m / 60)} hr left`;
}

const TIME = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit'});
const DAY_TIME = new Intl.DateTimeFormat(undefined, {weekday: 'short', hour: 'numeric', minute: '2-digit'});
export function clockTime(iso: string) {
  const d = new Date(iso);
  return (d.toDateString() === new Date().toDateString() ? TIME : DAY_TIME).format(d);
}

export const specLine = (l: Pick<Listing, 'factory' | 'version'>) => [l.factory, l.version].filter(Boolean).join(' · ');

export const listingUrl = (id: string) => `${location.origin}/w/${id}`;

const JOINED = new Intl.DateTimeFormat(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
export const joined = (iso: string) => JOINED.format(new Date(iso));
