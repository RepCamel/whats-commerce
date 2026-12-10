import {api} from '../lib/api';
import {Glyph} from '../lib/icons';
import {backouts} from './Purchases';
import {useTitle} from '../lib/title';
import {useParams} from '@solidjs/router';
import {refreshListings} from './inventory-store';
import {createResource, createSignal, Show} from 'solid-js';
import {money, OUTCOME_LABEL, OUTCOME_TONE, stamp} from '../lib/format';
import {photoUrl, type Purchase, type PurchaseOutcome} from '@wc/shared';
import {Avatar, Badge, Button, Cell, createAction, EmptyState, ListSection, Toggle} from '@ex-operato/design-kit';

const record = (s: Purchase['buyer']['stats']) => `${s.completed} went through · ${backouts(s.backedOut)}`;

export default function PurchaseDetail() {
  const params = useParams<{id: string}>();
  const [purchase, {mutate, refetch}] = createResource(
    () => params.id,
    id => api<Purchase>(`/purchases/${id}`),
  );
  useTitle(() => purchase.latest?.title ?? 'Purchase');
  const [markSold, setMarkSold] = createSignal(true);
  const [note, setNote] = createSignal<string | undefined>();
  const {busy, error, run} = createAction();

  const resolve = (outcome: PurchaseOutcome) =>
    run(async () => {
      mutate(await api<Purchase>(`/purchases/${params.id}`, {method: 'PUT', body: {outcome, note: note(), markSold: markSold()}}));
      refreshListings();
    });

  const trust = (p: Purchase, on: boolean) =>
    run(async () => {
      await api(`/users/${p.buyer.id}/scopes`, {method: 'PUT', body: {scopes: on ? ['canReserve'] : []}});
      await refetch();
    });

  return (
    <>
      <nav class="crumb">
        <a href="/manage/purchases">
          {Glyph.back()}
          Purchases
        </a>
      </nav>
      <Show
        when={purchase.latest}
        fallback={
          <Show when={purchase.error}>
            <EmptyState title="Not found">This purchase link doesn’t match anything.</EmptyState>
          </Show>
        }
      >
        {p => (
          <div class="review">
            <div class="review-head">
              <Show when={p().photoId} fallback={<span class="review-photo thumb-empty">{Glyph.watch()}</span>}>
                {id => <img class="review-photo" src={photoUrl(id())} alt="" />}
              </Show>
              <div>
                <h1>{p().title}</h1>
                <p>
                  {money(p().price)} · {p().held ? 'Held' : 'Messaged'} {stamp(p().createdAt)}
                </p>
                <Badge tone={OUTCOME_TONE[p().outcome]}>{OUTCOME_LABEL[p().outcome]}</Badge>
              </div>
            </div>

            <ListSection title="Buyer">
              <Cell
                lead={<Avatar name={p().buyer.username} size={32} />}
                title={p().buyer.username}
                detail={record(p().buyer.stats)}
                chevron
                href={`/manage/users/${p().buyer.id}`}
              />
              <Cell title="Trusted" trailing={<Toggle label="Trusted" checked={p().buyer.trusted} onChange={v => void trust(p(), v)} />} />
            </ListSection>

            <ListSection title="Note">
              <Cell>
                <textarea
                  rows="2"
                  placeholder="Optional. Paid by Wise, shipped Tuesday…"
                  value={note() ?? p().note}
                  onInput={e => setNote(e.currentTarget.value)}
                  maxLength={500}
                />
              </Cell>
            </ListSection>

            <Show
              when={p().outcome === 'pending'}
              fallback={
                <ListSection foot={p().resolvedAt ? `Marked ${OUTCOME_LABEL[p().outcome].toLowerCase()} ${stamp(p().resolvedAt!)}.` : undefined}>
                  <Cell action onClick={() => void resolve('pending')} disabled={busy()}>
                    Reopen
                  </Cell>
                </ListSection>
              }
            >
              <Show when={p().listingId}>
                <ListSection foot="Ends any hold and moves the piece to Sold.">
                  <Cell title="Mark as Sold" trailing={<Toggle label="Mark as Sold" checked={markSold()} onChange={setMarkSold} />} />
                </ListSection>
              </Show>
              <div class="review-actions">
                <Button block disabled={busy()} onClick={() => void resolve('completed')}>
                  Went Through
                </Button>
                <Button block variant="gray" class="danger-text" disabled={busy()} onClick={() => void resolve('backed_out')}>
                  Backed Out
                </Button>
                <Button block variant="plain" disabled={busy()} onClick={() => void resolve('dismissed')}>
                  Dismiss
                </Button>
              </div>
            </Show>
            <Show when={error()}>
              <p class="dk-error center">{error()}</p>
            </Show>
            <Show when={p().listingId}>
              <ListSection>
                <Cell href={`/w/${p().listingId}`} title="View Listing" chevron />
              </ListSection>
            </Show>
          </div>
        )}
      </Show>
    </>
  );
}
