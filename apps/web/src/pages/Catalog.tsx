import {useMemo} from 'react';
import {useTitle} from '../lib/title';
import {useSearchParams} from 'wouter';
import {catalog} from '../lib/catalog';
import {useStore} from '../lib/session';
import {KIND_PLURAL, LISTING_KINDS, type Listing} from '@wc/shared';
import {CardSkeletons, ListingCard} from '../components/ListingCard';
import {Button, Chip, Container, EmptyState, Scroller, SearchField} from '@ex-operato/design-kit';

const haystack = (l: Listing) => [l.brand, l.model, l.factory, l.version, ...Object.values(l.specs), l.notes].join(' ').toLowerCase();

type Param = 'q' | 'brand' | 'type';

export default function Catalog() {
  useTitle(undefined);
  const store = useStore();
  const {data: list, loading} = catalog();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const brand = params.get('brand') ?? '';
  const kind = params.get('type') ?? '';
  const all = useMemo(() => list ?? [], [list]);

  const setParam = (next: Partial<Record<Param, string | undefined>>, opts?: {replace?: boolean}) =>
    setParams(prev => {
      const out = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(next)) {
        if (v) out.set(k, v);
        else out.delete(k);
      }
      return out;
    }, opts);

  const kinds = useMemo(() => LISTING_KINDS.filter(k => all.some(l => l.kind === k)), [all]);

  const brands = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of all) counts.set(l.brand, (counts.get(l.brand) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  }, [all]);

  const shown = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter(l => (!kind || l.kind === kind) && (!brand || l.brand === brand) && terms.every(t => haystack(l).includes(t)));
  }, [all, q, kind, brand]);

  const clear = () => setParam({q: undefined, brand: undefined, type: undefined});

  return (
    <Container>
      <header className="store-head">
        <h1>{store?.name}</h1>
      </header>

      {all.length > 0 && (
        <div className="toolbar">
          <SearchField value={q} onInput={v => setParam({q: v || undefined}, {replace: true})} placeholder="Search" />
          {kinds.length > 1 && (
            <Scroller className="brand-chips" label="Type" role="toolbar">
              <Chip pressed={!kind} onClick={() => setParam({type: undefined})}>
                Everything
              </Chip>
              {kinds.map(k => (
                <Chip key={k} pressed={kind === k} onClick={() => setParam({type: kind === k ? undefined : k})}>
                  {KIND_PLURAL[k]}
                </Chip>
              ))}
            </Scroller>
          )}
          {brands.length > 1 && (
            <Scroller className="brand-chips" label="Brand" role="toolbar">
              <Chip pressed={!brand} onClick={() => setParam({brand: undefined})}>
                All
              </Chip>
              {brands.map(b => (
                <Chip key={b} pressed={brand === b} onClick={() => setParam({brand: brand === b ? undefined : b})}>
                  {b}
                </Chip>
              ))}
            </Scroller>
          )}
        </div>
      )}

      {loading && !list ? (
        <div className="grid">
          <CardSkeletons />
        </div>
      ) : shown.length > 0 ? (
        <div className="grid">
          {shown.map((l, i) => (
            <ListingCard key={l.id} listing={l} eager={i < 4} />
          ))}
        </div>
      ) : all.length > 0 ? (
        <EmptyState
          title="No results"
          action={
            <Button variant="gray" onClick={clear}>
              Clear Search
            </Button>
          }
        >
          Try a different search or filter.
        </EmptyState>
      ) : (
        <EmptyState title="Nothing here yet">New pieces are on the way. Check back soon.</EmptyState>
      )}
    </Container>
  );
}
