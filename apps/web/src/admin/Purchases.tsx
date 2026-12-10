import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {Thumb} from '../components/Thumb';
import type {Purchase, PurchaseOutcome} from '@wc/shared';
import {createResource, createSignal, For, Show} from 'solid-js';
import {ago, money, OUTCOME_LABEL, OUTCOME_TONE} from '../lib/format';
import {Badge, Cell, EmptyState, Group, PageHead, Segmented} from '@ex-operato/design-kit';

type Filter = PurchaseOutcome | 'all';
const FILTERS: {value: Filter; label: string}[] = [
  {value: 'pending', label: 'Pending'},
  {value: 'completed', label: 'Went Through'},
  {value: 'backed_out', label: 'Backed Out'},
  {value: 'all', label: 'All'},
];

export const backouts = (n: number) => (n === 1 ? '1 backout' : `${n} backouts`);

export function PurchaseRow(p: {p: Purchase; showBuyer?: boolean}) {
  const detail = () =>
    [p.showBuyer === false ? undefined : p.p.buyer.username, p.p.held ? 'Held' : 'Messaged', money(p.p.price), ago(p.p.createdAt)]
      .filter(Boolean)
      .join(' · ');
  return (
    <Cell
      lead={<Thumb id={p.p.photoId} />}
      title={p.p.title}
      detail={detail()}
      value={
        p.p.outcome === 'pending' && p.p.buyer.stats.backedOut > 0 && p.showBuyer !== false ? (
          <Badge tone="bad">{backouts(p.p.buyer.stats.backedOut)}</Badge>
        ) : (
          <Badge tone={OUTCOME_TONE[p.p.outcome]}>{OUTCOME_LABEL[p.p.outcome]}</Badge>
        )
      }
      chevron
      href={`/manage/purchases/${p.p.id}`}
    />
  );
}

export default function Purchases() {
  useTitle(() => 'Purchases');
  const [filter, setFilter] = createSignal<Filter>('pending');
  const [list] = createResource(filter, f => api<Purchase[]>(`/purchases${f === 'all' ? '' : `?outcome=${f}`}`));

  return (
    <>
      <PageHead title="Purchases" sub="Every Buy tap and hold from a signed-in buyer. Mark what went through and who backed out." />
      <div class="toolbar">
        <Segmented label="Filter" value={filter()} options={FILTERS} onChange={setFilter} />
      </div>
      <Show when={list.latest}>
        {rows => (
          <Show
            when={rows().length > 0}
            fallback={
              <EmptyState title={filter() === 'pending' ? 'All caught up' : 'Nothing here yet'}>
                {filter() === 'pending'
                  ? 'When a buyer taps Buy or holds a piece, it shows up here. The link in their WhatsApp message opens it too.'
                  : 'Purchases you review will show up here.'}
              </EmptyState>
            }
          >
            <Group class="inventory">
              <For each={rows()}>{p => <PurchaseRow p={p} />}</For>
            </Group>
          </Show>
        )}
      </Show>
    </>
  );
}
