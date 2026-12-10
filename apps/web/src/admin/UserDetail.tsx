import {Glyph} from '../lib/icons';
import {api, me} from '../lib/api';
import {owner} from '../lib/session';
import {joined} from '../lib/format';
import {useTitle} from '../lib/title';
import {PurchaseRow} from './Purchases';
import {createResource, For, Show} from 'solid-js';
import type {UserDetail as Detail} from '@wc/shared';
import {useNavigate, useParams} from '@solidjs/router';
import {Avatar, Cell, createAction, EmptyState, Group, ListSection, Stat, StatGrid, Toggle} from '@ex-operato/design-kit';

const ROLE_LABEL = {owner: 'Owner', admin: 'Admin', customer: 'Customer'} as const;

export default function UserDetail() {
  const params = useParams<{id: string}>();
  const navigate = useNavigate();
  const [user, {refetch}] = createResource(
    () => params.id,
    id => api<Detail>(`/users/${id}`),
  );
  useTitle(() => user.latest?.username ?? 'Person');
  const {busy, error, run} = createAction();
  const self = () => user.latest?.id === me()?.id;

  const act = (fn: () => Promise<unknown>) =>
    run(async () => {
      await fn();
      await refetch();
    });

  const remove = (u: Detail) => {
    if (!confirm(`Delete ${u.username}? Their history goes with them.`)) return;
    void run(async () => {
      await api(`/users/${u.id}`, {method: 'DELETE'});
      navigate('/manage/users', {replace: true});
    });
  };

  return (
    <>
      <nav class="crumb">
        <a href="/manage/users">
          {Glyph.back()}
          People
        </a>
      </nav>
      <Show
        when={user.latest}
        fallback={
          <Show when={user.error}>
            <EmptyState title="Not found">This link doesn’t match anyone.</EmptyState>
          </Show>
        }
      >
        {u => (
          <div class="review">
            <div class="person-head">
              <Avatar name={u().username} size={64} />
              <h1>{u().username}</h1>
              <p>
                {ROLE_LABEL[u().role]} · Joined {joined(u().createdAt)}
                <Show when={u().invite}> · Invite “{u().invite}”</Show>
              </p>
            </div>

            <StatGrid columns={3}>
              <Stat label="Went Through" value={u().stats.completed} tone="ok" />
              <Stat label="Backed Out" value={u().stats.backedOut} tone={u().stats.backedOut ? 'bad' : undefined} />
              <Stat label="Pending" value={u().stats.pending} />
            </StatGrid>

            <Show when={u().role === 'customer'}>
              <ListSection foot="Trusted buyers can hold pieces when Holds is set to Trusted Buyers.">
                <Cell
                  title="Trusted"
                  trailing={
                    <Toggle
                      label="Trusted"
                      checked={u().scopes.includes('canReserve')}
                      onChange={v => void act(() => api(`/users/${u().id}/scopes`, {method: 'PUT', body: {scopes: v ? ['canReserve'] : []}}))}
                    />
                  }
                />
              </ListSection>
            </Show>

            <ListSection title="Purchases">
              <Show when={u().purchases.length} fallback={<Cell title={<span class="muted">No purchases yet</span>} />}>
                <Group class="inventory">
                  <For each={u().purchases}>{p => <PurchaseRow p={p} showBuyer={false} />}</For>
                </Group>
              </Show>
            </ListSection>

            <Show when={owner() && !self() && u().role !== 'owner'}>
              <ListSection>
                <Cell
                  action
                  disabled={busy()}
                  onClick={() =>
                    void act(() => api(`/users/${u().id}/role`, {method: 'PUT', body: {role: u().role === 'admin' ? 'customer' : 'admin'}}))
                  }
                >
                  {u().role === 'admin' ? 'Remove Admin Access' : 'Make Admin'}
                </Cell>
                <Cell danger disabled={busy()} onClick={() => remove(u())}>
                  Delete Account
                </Cell>
              </ListSection>
            </Show>
            <Show when={error()}>
              <p class="dk-error center">{error()}</p>
            </Show>
          </div>
        )}
      </Show>
    </>
  );
}
