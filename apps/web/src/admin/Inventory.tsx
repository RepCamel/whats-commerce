import {useNow} from '../lib/clock';
import {useTitle} from '../lib/title';
import {useMemo, useState} from 'react';
import {listingTitle} from '@wc/shared';
import {Thumb} from '../components/Thumb';
import {inventory} from './inventory-store';
import {Redirect, useSearchParams} from 'wouter';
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

export default function Inventory() {
  useTitle('Inventory');
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const now = useNow(15_000);
  const latest = inventory(s => s.data);

  const all = useMemo(() => latest ?? [], [latest]);
  const counts = useMemo(() => {
    const c: Record<Filter, number> = {all: 0, available: 0, held: 0, reserved: 0, sold: 0, hidden: 0};
    for (const l of all) {
      c.all++;
      c[stateOf(l)]++;
    }
    return c;
  }, [all]);
  const shown = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all
      .filter(l => filter === 'all' || stateOf(l) === filter)
      .filter(l => terms.every(t => `${l.brand} ${l.model} ${l.factory} ${l.version} ${Object.values(l.specs).join(' ')}`.toLowerCase().includes(t)));
  }, [all, q, filter]);
  const options = FILTERS.filter(f => f.value === 'all' || counts[f.value] > 0 || f.value === filter);

  const edit = params.get('edit');
  if (edit) return <Redirect to={`/manage/listings/${edit}`} />;

  return (
    <>
      <PageHead
        title="Inventory"
        sub={
          latest ? (
            <>
              {counts.all === 1 ? '1 listing' : `${counts.all} listings`} · {counts.available} available
            </>
          ) : (
            'Loading…'
          )
        }
      >
        <Button icon={Icon.plus()} href="/manage/listings/new">
          New Listing
        </Button>
      </PageHead>

      {params.get('welcome') && (
        <Alert tone="ok" className="welcome">
          <b>Your store is live.</b> Share your link with buyers: <a href="/">{location.host}</a>
          <button
            type="button"
            className="welcome-close"
            aria-label="Dismiss"
            onClick={() =>
              setParams(prev => {
                const out = new URLSearchParams(prev);
                out.delete('welcome');
                return out;
              })
            }
          >
            {Icon.close()}
          </button>
        </Alert>
      )}

      {latest && counts.all > 0 && (
        <div className="toolbar">
          <SearchField value={q} onInput={setQ} placeholder="Search inventory" />
          {options.length > 2 && <Segmented label="Filter" value={filter} options={options} onChange={setFilter} />}
        </div>
      )}

      {latest &&
        (counts.all === 0 ? (
          <EmptyState
            title="No listings yet"
            action={
              <Button icon={Icon.plus()} href="/manage/listings/new">
                Add Your First Listing
              </Button>
            }
          >
            Add photos, a price and a few details. Buyers can message you on WhatsApp in one tap.
          </EmptyState>
        ) : shown.length === 0 ? (
          <p className="muted center">No listings match.</p>
        ) : (
          <Group className="inventory">
            {shown.map(l => (
              <Cell
                key={l.id}
                lead={<Thumb id={l.photos[0]?.id} />}
                title={listingTitle(l)}
                detail={
                  l.hold
                    ? `Held by ${l.hold.holder ?? 'a buyer'} · ${timeLeft(l.hold.until, now)}`
                    : [specLine(l), money(l.price)].filter(Boolean).join(' · ')
                }
                value={<Badge tone={STATUS_TONE[stateOf(l)]}>{STATUS_LABEL[stateOf(l)]}</Badge>}
                chevron
                href={`/manage/listings/${l.id}`}
              />
            ))}
          </Group>
        ))}
    </>
  );
}
