import {api, me} from '../lib/api';
import {backouts} from './Purchases';
import {joined} from '../lib/format';
import {useTitle} from '../lib/title';
import {inviteUrl} from '../lib/format';
import {InviteSheet, shareInvite} from './InviteSheet';
import {inviteOpen, type Invite, type UserSummary} from '@wc/shared';
import {createMemo, createResource, createSignal, For, Show} from 'solid-js';
import {ActionSheet, Avatar, Badge, Cell, copyText, Icon, ListSection, PageHead, SearchField, type SheetAction} from '@ex-operato/design-kit';

const ROLE_LABEL = {owner: 'Owner', admin: 'Admin', customer: 'Customer'} as const;

const usesLabel = (i: Invite) => (i.maxUses === null ? `${i.uses} joined` : `${i.uses} of ${i.maxUses} used`);

export default function Users() {
  useTitle(() => 'People');
  const [users] = createResource(() => api<UserSummary[]>('/users'));
  const [invites, {refetch: refetchInvites}] = createResource(() => api<Invite[]>('/invites'));
  const [creating, setCreating] = createSignal(false);
  const [picked, setPicked] = createSignal<Invite | null>(null);
  const [q, setQ] = createSignal('');
  const [error, setError] = createSignal('');

  const filtered = createMemo(() => (users.latest ?? []).filter(u => u.username.toLowerCase().includes(q().toLowerCase().trim())));
  const staff = () => filtered().filter(u => u.role !== 'customer');
  const customers = () => filtered().filter(u => u.role === 'customer');
  const open = () => (invites.latest ?? []).filter(inviteOpen);

  const actions = (): SheetAction[] => {
    const i = picked();
    if (!i) return [];
    return [
      {label: 'Copy Link', run: () => void copyText(inviteUrl(i.code))},
      {label: 'Send on WhatsApp', run: () => window.open(shareInvite(i), '_blank', 'noopener')},
      {
        label: 'Revoke Link',
        danger: true,
        run: () => {
          setError('');
          void api(`/invites/${i.id}`, {method: 'DELETE'})
            .then(() => refetchInvites())
            .catch(e => setError(e instanceof Error ? e.message : String(e)));
        },
      },
    ];
  };

  const row = (u: UserSummary) => (
    <Cell
      lead={<Avatar name={u.username} size={32} />}
      title={u.username}
      detail={[`Joined ${joined(u.createdAt)}`, u.invite && `via “${u.invite}”`].filter(Boolean).join(' ')}
      value={
        <span class="badges">
          <Show when={u.stats.backedOut > 0}>
            <Badge tone="bad">{backouts(u.stats.backedOut)}</Badge>
          </Show>
          <Show when={u.role === 'customer' && u.scopes.includes('canReserve')} fallback={<span>{ROLE_LABEL[u.role]}</span>}>
            <Badge tone="ok">Trusted</Badge>
          </Show>
        </span>
      }
      chevron={u.id !== me()?.id}
      href={u.id === me()?.id ? undefined : `/manage/users/${u.id}`}
    />
  );

  return (
    <>
      <PageHead title="People" sub="Invite buyers, see who follows through, and decide who you trust.">
        <Show when={(users.latest?.length ?? 0) > 8}>
          <SearchField value={q()} onInput={setQ} placeholder="Search people" />
        </Show>
      </PageHead>
      <Show when={error()}>
        <p class="dk-error">{error()}</p>
      </Show>

      <ListSection title="Invites" foot="Invite links let people join, even when sign-ups are invite only.">
        <For each={open()}>
          {i => (
            <Cell
              title={i.label || 'Invite link'}
              detail={[usesLabel(i), i.trusted && 'Joins as Trusted'].filter(Boolean).join(' · ')}
              chevron
              onClick={() => setPicked(i)}
            />
          )}
        </For>
        <Cell action lead={Icon.plus()} onClick={() => setCreating(true)}>
          New Invite Link
        </Cell>
      </ListSection>

      <Show when={users.latest}>
        <ListSection title="Team">
          <For each={staff()}>{row}</For>
        </ListSection>
        <ListSection title="Customers" foot={customers().length ? 'Tap someone to see their purchases and trust them for holds.' : undefined}>
          <Show when={customers().length} fallback={<Cell title={<span class="muted">No customers yet</span>} />}>
            <For each={customers()}>{row}</For>
          </Show>
        </ListSection>
      </Show>

      <ActionSheet open={!!picked()} onClose={() => setPicked(null)} title={picked()?.label || 'Invite link'} actions={actions()} />
      <InviteSheet open={creating()} onClose={() => setCreating(false)} onCreated={() => void refetchInvites()} />
    </>
  );
}
