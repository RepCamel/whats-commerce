import {Glyph} from '../lib/icons';
import {useNow} from '../lib/clock';
import {useTitle} from '../lib/title';
import {inventory} from './inventory-store';
import {ListingEditor} from './ListingEditor';
import {useSearchParams} from '@solidjs/router';
import {createMemo, createSignal, For, Show} from 'solid-js';
import {listingTitle, photoUrl, type Listing} from '@wc/shared';
import {money, specLine, stateOf, STATUS_LABEL, STATUS_TONE, timeLeft, type ListingState} from '../lib/format';
import {Alert, Badge, Button, Cell, EmptyState, Group, Icon, PageHead, SearchField, Segmented} from '@ex-operato/design-kit';

type Filter = 'all' | ListingState;
const FILTERS: {value: Filter; label: string}[] = [
  {value: 'all', label: 'All'},
  {value: 'available', label: 'Available'},
  {value: 'held', label: 'On Hold'},
  {value: 'reserved', label: 'Reserved'},
  {value: 'sold', label: 'Sold'},
  {value: 'hidden', label: 'Hidden'},
];

function Thumb(p: {l: Listing}) {
  return (
    <Show when={p.l.photos[0]} fallback={<span class="thumb thumb-empty">{Glyph.watch()}</span>}>
      {ph => <img class="thumb" src={photoUrl(ph().id)} alt="" loading="lazy" />}
    </Show>
  );
}

export default function Inventory() {
  useTitle(() => 'Inventory');
  const [params, setParams] = useSearchParams<{edit?: string; welcome?: string}>();
  const [creating, setCreating] = createSignal(false);
  const [filter, setFilter] = createSignal<Filter>('all');
  const [q, setQ] = createSignal('');
  const now = useNow(15_000);

  const all = () => inventory.latest ?? [];
  const editing = () => (params.edit ? all().find(l => l.id === params.edit) : undefined);
  const counts = createMemo(() => {
    const c: Record<Filter, number> = {all: 0, available: 0, held: 0, reserved: 0, sold: 0, hidden: 0};
    for (const l of all()) {
      c.all++;
      c[stateOf(l)]++;
    }
    return c;
  });
  const shown = createMemo(() => {
    const terms = q().toLowerCase().split(/\s+/).filter(Boolean);
    return all()
      .filter(l => filter() === 'all' || stateOf(l) === filter())
      .filter(l => terms.every(t => `${l.brand} ${l.model} ${l.factory} ${l.version}`.toLowerCase().includes(t)));
  });
  const options = createMemo(() => FILTERS.filter(f => f.value === 'all' || counts()[f.value] > 0 || f.value === filter()));

  return (
    <>
      <PageHead
        title="Inventory"
        sub={
          <Show when={inventory.latest} fallback="Loading…">
            {counts().all === 1 ? '1 listing' : `${counts().all} listings`} · {counts().available} available
          </Show>
        }
      >
        <Button icon={Icon.plus()} onClick={() => setCreating(true)}>
          New Listing
        </Button>
      </PageHead>

      <Show when={params.welcome}>
        <Alert tone="ok" class="welcome">
          <b>Your store is live.</b> Share your link with buyers: <a href="/">{location.host}</a>
          <button type="button" class="welcome-close" aria-label="Dismiss" onClick={() => setParams({welcome: undefined})}>
            {Icon.close()}
          </button>
        </Alert>
      </Show>

      <Show when={inventory.latest && counts().all > 0}>
        <div class="toolbar">
          <SearchField value={q()} onInput={setQ} placeholder="Search inventory" />
          <Show when={options().length > 2}>
            <Segmented label="Filter" value={filter()} options={options()} onChange={setFilter} />
          </Show>
        </div>
      </Show>

      <Show when={inventory.latest}>
        <Show
          when={counts().all > 0}
          fallback={
            <EmptyState
              title="No listings yet"
              action={
                <Button icon={Icon.plus()} onClick={() => setCreating(true)}>
                  Add Your First Listing
                </Button>
              }
            >
              Add photos, a price and a few details. Buyers can message you on WhatsApp in one tap.
            </EmptyState>
          }
        >
          <Show when={shown().length > 0} fallback={<p class="muted center">No listings match.</p>}>
            <Group class="inventory">
              <For each={shown()}>
                {l => (
                  <Cell
                    lead={<Thumb l={l} />}
                    title={listingTitle(l)}
                    detail={
                      l.hold
                        ? `Held by ${l.hold.holder ?? 'a buyer'} · ${timeLeft(l.hold.until, now())}`
                        : [specLine(l), money(l.price)].filter(Boolean).join(' · ')
                    }
                    value={<Badge tone={STATUS_TONE[stateOf(l)]}>{STATUS_LABEL[stateOf(l)]}</Badge>}
                    chevron
                    onClick={() => setParams({edit: l.id})}
                  />
                )}
              </For>
            </Group>
          </Show>
        </Show>
      </Show>

      <Show when={creating()}>
        <ListingEditor onClose={() => setCreating(false)} />
      </Show>
      <Show when={editing()} keyed>
        {l => <ListingEditor listing={l} onClose={() => setParams({edit: undefined})} />}
      </Show>
    </>
  );
}
