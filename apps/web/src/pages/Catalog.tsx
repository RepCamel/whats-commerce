import {store} from '../lib/session';
import {useTitle} from '../lib/title';
import {catalog} from '../lib/catalog';
import {createMemo, For, Show} from 'solid-js';
import {useSearchParams} from '@solidjs/router';
import {KIND_PLURAL, LISTING_KINDS, type Listing} from '@wc/shared';
import {CardSkeletons, ListingCard} from '../components/ListingCard';
import {Button, Chip, Container, EmptyState, Scroller, SearchField} from '@ex-operato/design-kit';

const haystack = (l: Listing) => [l.brand, l.model, l.factory, l.version, ...Object.values(l.specs), l.notes].join(' ').toLowerCase();

export default function Catalog() {
  useTitle(() => undefined);
  const [params, setParams] = useSearchParams<{q?: string; brand?: string; type?: string}>();
  const q = () => params.q ?? '';
  const brand = () => params.brand ?? '';
  const kind = () => params.type ?? '';

  const kinds = createMemo(() => LISTING_KINDS.filter(k => (catalog() ?? []).some(l => l.kind === k)));

  const brands = createMemo(() => {
    const counts = new Map<string, number>();
    for (const l of catalog() ?? []) counts.set(l.brand, (counts.get(l.brand) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name);
  });

  const shown = createMemo(() => {
    const terms = q().toLowerCase().split(/\s+/).filter(Boolean);
    return (catalog() ?? []).filter(
      l => (!kind() || l.kind === kind()) && (!brand() || l.brand === brand()) && terms.every(t => haystack(l).includes(t)),
    );
  });

  const clear = () => setParams({q: undefined, brand: undefined, type: undefined});

  return (
    <Container>
      <header class="store-head">
        <h1>
          {store()?.name}.
          <Show when={store()?.tagline}>
            <span> {store()?.tagline}</span>
          </Show>
        </h1>
      </header>

      <Show when={(catalog()?.length ?? 0) > 0}>
        <div class="toolbar">
          <SearchField value={q()} onInput={v => setParams({q: v || undefined}, {replace: true})} placeholder="Search" />
          <Show when={kinds().length > 1}>
            <Scroller class="brand-chips" label="Type" role="toolbar">
              <Chip pressed={!kind()} onClick={() => setParams({type: undefined})}>
                Everything
              </Chip>
              <For each={kinds()}>
                {k => (
                  <Chip pressed={kind() === k} onClick={() => setParams({type: kind() === k ? undefined : k})}>
                    {KIND_PLURAL[k]}
                  </Chip>
                )}
              </For>
            </Scroller>
          </Show>
          <Show when={brands().length > 1}>
            <Scroller class="brand-chips" label="Brand" role="toolbar">
              <Chip pressed={!brand()} onClick={() => setParams({brand: undefined})}>
                All
              </Chip>
              <For each={brands()}>
                {b => (
                  <Chip pressed={brand() === b} onClick={() => setParams({brand: brand() === b ? undefined : b})}>
                    {b}
                  </Chip>
                )}
              </For>
            </Scroller>
          </Show>
        </div>
      </Show>

      <Show
        when={!catalog.loading || catalog.latest}
        fallback={
          <div class="grid">
            <CardSkeletons />
          </div>
        }
      >
        <Show
          when={shown().length > 0}
          fallback={
            <Show
              when={(catalog()?.length ?? 0) > 0}
              fallback={<EmptyState title="Nothing here yet">New pieces are on the way. Check back soon.</EmptyState>}
            >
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
            </Show>
          }
        >
          <div class="grid">
            <For each={shown()}>{(l, i) => <ListingCard listing={l} eager={i() < 4} />}</For>
          </div>
        </Show>
      </Show>
    </Container>
  );
}
