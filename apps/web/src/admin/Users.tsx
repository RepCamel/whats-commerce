import {api, me} from '../lib/api';
import {joined} from '../lib/format';
import {useTitle} from '../lib/title';
import {owner, store} from '../lib/session';
import type {Scope, UserSummary} from '@wc/shared';
import {createMemo, createResource, createSignal, For, Show} from 'solid-js';
import {ActionSheet, Avatar, Cell, ListSection, PageHead, SearchField, type SheetAction} from '@ex-operato/design-kit';

const ROLE_LABEL = {owner: 'Owner', admin: 'Admin', customer: 'Customer'} as const;

export default function Users() {
  useTitle(() => 'People');
  const [users, {refetch}] = createResource(() => api<UserSummary[]>('/users'));
  const [picked, setPicked] = createSignal<UserSummary | null>(null);
  const [q, setQ] = createSignal('');
  const [error, setError] = createSignal('');

  const filtered = createMemo(() => (users.latest ?? []).filter(u => u.username.toLowerCase().includes(q().toLowerCase().trim())));
  const staff = () => filtered().filter(u => u.role !== 'customer');
  const customers = () => filtered().filter(u => u.role === 'customer');

  const act = (fn: () => Promise<unknown>) => {
    setError('');
    void fn()
      .then(() => refetch())
      .catch(e => setError(e instanceof Error ? e.message : String(e)));
  };
  const setRole = (u: UserSummary, role: 'admin' | 'customer') => () => act(() => api(`/users/${u.id}/role`, {method: 'PUT', body: {role}}));
  const setScopes = (u: UserSummary, scopes: Scope[]) => () => act(() => api(`/users/${u.id}/scopes`, {method: 'PUT', body: {scopes}}));
  const approved = (u: UserSummary) => u.scopes.includes('canReserve');

  const actions = (): SheetAction[] => {
    const u = picked();
    if (!u) return [];
    const approval: SheetAction = approved(u)
      ? {label: 'Remove Hold Approval', run: setScopes(u, [])}
      : {label: 'Approve for Holds', run: setScopes(u, ['canReserve'])};
    if (!owner()) return [approval];
    return [
      ...(u.role === 'customer' ? [approval] : []),
      u.role === 'admin' ? {label: 'Remove Admin Access', run: setRole(u, 'customer')} : {label: 'Make Admin', run: setRole(u, 'admin')},
      {
        label: 'Delete Account',
        danger: true,
        run: () => {
          if (confirm(`Delete ${u.username}? They’ll lose their saved pieces.`)) act(() => api(`/users/${u.id}`, {method: 'DELETE'}));
        },
      },
    ];
  };

  const row = (u: UserSummary) => {
    const locked = u.role === 'owner' || u.id === me()?.id || (!owner() && u.role !== 'customer');
    return (
      <Cell
        lead={<Avatar name={u.username} size={32} />}
        title={u.username}
        detail={`Joined ${joined(u.createdAt)}`}
        value={u.role === 'customer' && approved(u) ? 'Approved Buyer' : ROLE_LABEL[u.role]}
        chevron={!locked}
        onClick={locked ? undefined : () => setPicked(u)}
      />
    );
  };

  return (
    <>
      <PageHead title="People" sub="Admins can manage listings and approve buyers. Only the owner can change settings and roles.">
        <Show when={(users.latest?.length ?? 0) > 8}>
          <SearchField value={q()} onInput={setQ} placeholder="Search people" />
        </Show>
      </PageHead>
      <Show when={error()}>
        <p class="dk-error">{error()}</p>
      </Show>
      <Show when={users.latest}>
        <ListSection title="Team">
          <For each={staff()}>{row}</For>
        </ListSection>
        <ListSection
          title="Customers"
          foot={
            !customers().length
              ? 'People who create an account will show up here.'
              : store()?.reservations === 'approved'
                ? 'Tap a customer to approve them for holds.'
                : owner()
                  ? 'Tap someone to make them an admin or approve them for holds.'
                  : 'Tap a customer to approve them for holds.'
          }
        >
          <Show when={customers().length} fallback={<Cell title={<span class="muted">No customers yet</span>} />}>
            <For each={customers()}>{row}</For>
          </Show>
        </ListSection>
      </Show>
      <ActionSheet open={!!picked()} onClose={() => setPicked(null)} title={picked()?.username} actions={actions()} />
    </>
  );
}
