import {inventory} from './inventory-store';
import {kindFields, type Listing, type ListingKind, type Specs} from '@wc/shared';

const PER_ITEM = new Set(['condition', 'set', 'year', 'serial', 'reference']);
const PER_FACTORY = new Set(['weight', 'movement']);
const UNANIMOUS = new Set(['dial', 'color']);

export type Learned = {specs: Specs; version?: string; price?: number; count: number};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const ref = (s: string | undefined) => (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function mode(values: (string | undefined)[], unanimous: boolean): string | undefined {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  if (!counts.size || (unanimous && counts.size > 1)) return undefined;
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

function firstOf(tiers: {pool: Listing[]; unanimous: boolean}[], get: (l: Listing) => string | undefined, alwaysUnanimous = false) {
  for (const t of tiers) {
    const v = mode(t.pool.map(get), t.unanimous || alwaysUnanimous);
    if (v) return v;
  }
  return undefined;
}

export function learn(kind: ListingKind, item: {brand: string; model: string; factory: string}, reference?: string): Learned {
  const model = (inventory.getState().data ?? [])
    .filter(l => l.kind === kind && same(l.brand, item.brand) && same(l.model, item.model))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (!model.length) return {specs: {}, count: 0};

  const byRef = reference ? model.filter(l => ref(l.specs.reference) === ref(reference)) : [];
  const ofFactory = (ls: Listing[]) => (item.factory ? ls.filter(l => same(l.factory, item.factory)) : []);
  const refFactory = ofFactory(byRef);
  const modelFactory = ofFactory(model);

  const general = [
    {pool: refFactory, unanimous: false},
    {pool: byRef, unanimous: false},
    {pool: model, unanimous: true},
  ];
  const factoryTiers = [
    {pool: refFactory, unanimous: false},
    {pool: modelFactory, unanimous: true},
  ];

  const specs: Specs = {};
  for (const f of kindFields(kind)) {
    if (PER_ITEM.has(f.key)) continue;
    const v = firstOf(PER_FACTORY.has(f.key) ? factoryTiers : general, l => l.specs[f.key], UNANIMOUS.has(f.key));
    if (v) specs[f.key] = v;
  }

  const version = firstOf(factoryTiers, l => l.version);
  const last = refFactory[0] ?? byRef[0] ?? modelFactory[0];
  const used = new Set([...refFactory, ...byRef, ...(byRef.length ? [] : model)]);
  return {specs, version, price: last?.price, count: used.size};
}
