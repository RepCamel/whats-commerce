import {Glyph} from '../lib/icons';
import {joined} from '../lib/format';
import {api, useMe} from '../lib/api';
import {useTitle} from '../lib/title';
import {useOwner} from '../lib/session';
import {PurchaseRow} from './Purchases';
import {useLocation, useParams} from 'wouter';
import type {UserDetail as Detail} from '@wc/shared';
import {Avatar, Cell, EmptyState, Group, ListSection, Stat, StatGrid, Toggle, useAction, useResource} from '@ex-operato/design-kit';

const ROLE_LABEL = {owner: 'Owner', admin: 'Admin', customer: 'Customer'} as const;

export default function UserDetail() {
  const params = useParams<{id: string}>();
  const [, navigate] = useLocation();
  const user = useResource(params.id, id => api<Detail>(`/users/${id}`));
  const u = user.data;
  useTitle(u?.username ?? 'Person');
  const {busy, error, run} = useAction();
  const me = useMe();
  const owner = useOwner();
  const self = !!u && u.id === me?.id;

  const act = (fn: () => Promise<unknown>) =>
    run(async () => {
      await fn();
      await user.refetch();
    });

  const remove = (x: Detail) => {
    if (!confirm(`Delete ${x.username}? Their history goes with them.`)) return;
    void run(async () => {
      await api(`/users/${x.id}`, {method: 'DELETE'});
      navigate('/manage/users', {replace: true});
    });
  };

  return (
    <>
      <nav className="crumb">
        <a href="/manage/users">
          {Glyph.back()}
          People
        </a>
      </nav>
      {!u ? (
        !!user.error && <EmptyState title="Not found">This link doesn’t match anyone.</EmptyState>
      ) : (
        <div className="review">
          <div className="person-head">
            <Avatar name={u.username} size={64} />
            <h1>{u.username}</h1>
            <p>
              {ROLE_LABEL[u.role]} · Joined {joined(u.createdAt)}
              {u.invite && <> · Invite “{u.invite}”</>}
            </p>
          </div>

          <StatGrid columns={3}>
            <Stat label="Went Through" value={u.stats.completed} tone="ok" />
            <Stat label="Backed Out" value={u.stats.backedOut} tone={u.stats.backedOut ? 'bad' : undefined} />
            <Stat label="Pending" value={u.stats.pending} />
          </StatGrid>

          {u.role === 'customer' && (
            <ListSection foot="Trusted buyers can hold pieces when Holds is set to Trusted Buyers.">
              <Cell
                title="Trusted"
                trailing={
                  <Toggle
                    label="Trusted"
                    checked={u.scopes.includes('canReserve')}
                    onChange={v => void act(() => api(`/users/${u.id}/scopes`, {method: 'PUT', body: {scopes: v ? ['canReserve'] : []}}))}
                  />
                }
              />
            </ListSection>
          )}

          <ListSection title="Purchases">
            {u.purchases.length ? (
              <Group className="inventory">
                {u.purchases.map(p => (
                  <PurchaseRow key={p.id} p={p} showBuyer={false} />
                ))}
              </Group>
            ) : (
              <Cell title={<span className="muted">No purchases yet</span>} />
            )}
          </ListSection>

          {owner && !self && u.role !== 'owner' && (
            <ListSection>
              <Cell
                action
                disabled={busy}
                onClick={() => void act(() => api(`/users/${u.id}/role`, {method: 'PUT', body: {role: u.role === 'admin' ? 'customer' : 'admin'}}))}
              >
                {u.role === 'admin' ? 'Remove Admin Access' : 'Make Admin'}
              </Cell>
              <Cell danger disabled={busy} onClick={() => remove(u)}>
                Delete Account
              </Cell>
            </ListSection>
          )}
          {error && <p className="dk-error center">{error}</p>}
        </div>
      )}
    </>
  );
}
