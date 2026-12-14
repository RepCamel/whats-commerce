import {useState} from 'react';
import {api} from '../lib/api';
import {useParams} from 'wouter';
import {Glyph} from '../lib/icons';
import {backouts} from './Purchases';
import {useTitle} from '../lib/title';
import {refreshListings} from './inventory-store';
import {money, OUTCOME_LABEL, OUTCOME_TONE, stamp} from '../lib/format';
import {photoUrl, type Purchase, type PurchaseOutcome} from '@wc/shared';
import {Avatar, Badge, Button, Cell, EmptyState, ListSection, Toggle, useAction, useResource} from '@ex-operato/design-kit';

const record = (s: Purchase['buyer']['stats']) => `${s.completed} went through · ${backouts(s.backedOut)}`;

export default function PurchaseDetail() {
  const params = useParams<{id: string}>();
  const purchase = useResource(params.id, id => api<Purchase>(`/purchases/${id}`));
  const p = purchase.data;
  useTitle(p?.title ?? 'Purchase');
  const [markSold, setMarkSold] = useState(true);
  const [note, setNote] = useState<string | undefined>();
  const {busy, error, run} = useAction();

  const resolve = (outcome: PurchaseOutcome) =>
    run(async () => {
      purchase.mutate(await api<Purchase>(`/purchases/${params.id}`, {method: 'PUT', body: {outcome, note, markSold}}));
      refreshListings();
    });

  const trust = (x: Purchase, on: boolean) =>
    run(async () => {
      await api(`/users/${x.buyer.id}/scopes`, {method: 'PUT', body: {scopes: on ? ['canReserve'] : []}});
      await purchase.refetch();
    });

  return (
    <>
      <nav className="crumb">
        <a href="/manage/purchases">
          {Glyph.back()}
          Purchases
        </a>
      </nav>
      {!p ? (
        !!purchase.error && <EmptyState title="Not found">This purchase link doesn’t match anything.</EmptyState>
      ) : (
        <div className="review">
          <div className="review-head">
            {p.photoId ? (
              <img className="review-photo" src={photoUrl(p.photoId)} alt="" />
            ) : (
              <span className="review-photo thumb-empty">{Glyph.watch()}</span>
            )}
            <div>
              <h1>{p.title}</h1>
              <p>
                {money(p.price)} · {p.held ? 'Held' : 'Messaged'} {stamp(p.createdAt)}
              </p>
              <Badge tone={OUTCOME_TONE[p.outcome]}>{OUTCOME_LABEL[p.outcome]}</Badge>
            </div>
          </div>

          <ListSection title="Buyer">
            <Cell
              lead={<Avatar name={p.buyer.username} size={32} />}
              title={p.buyer.username}
              detail={record(p.buyer.stats)}
              chevron
              href={`/manage/users/${p.buyer.id}`}
            />
            <Cell title="Trusted" trailing={<Toggle label="Trusted" checked={p.buyer.trusted} onChange={v => void trust(p, v)} />} />
          </ListSection>

          <ListSection title="Note">
            <Cell>
              <textarea
                rows={2}
                placeholder="Optional. Paid by Wise, shipped Tuesday…"
                value={note ?? p.note ?? ''}
                onChange={e => setNote(e.currentTarget.value)}
                maxLength={500}
              />
            </Cell>
          </ListSection>

          {p.outcome === 'pending' ? (
            <>
              {p.listingId && (
                <ListSection foot="Ends any hold and moves the piece to Sold.">
                  <Cell title="Mark as Sold" trailing={<Toggle label="Mark as Sold" checked={markSold} onChange={setMarkSold} />} />
                </ListSection>
              )}
              <div className="review-actions">
                <Button block disabled={busy} onClick={() => void resolve('completed')}>
                  Went Through
                </Button>
                <Button block variant="gray" className="danger-text" disabled={busy} onClick={() => void resolve('backed_out')}>
                  Backed Out
                </Button>
                <Button block variant="plain" disabled={busy} onClick={() => void resolve('dismissed')}>
                  Dismiss
                </Button>
              </div>
            </>
          ) : (
            <ListSection foot={p.resolvedAt ? `Marked ${OUTCOME_LABEL[p.outcome].toLowerCase()} ${stamp(p.resolvedAt)}.` : undefined}>
              <Cell action onClick={() => void resolve('pending')} disabled={busy}>
                Reopen
              </Cell>
            </ListSection>
          )}
          {error && <p className="dk-error center">{error}</p>}
          {p.listingId && (
            <ListSection>
              <Cell href={`/w/${p.listingId}`} title="View Listing" chevron />
            </ListSection>
          )}
        </div>
      )}
    </>
  );
}
