import {backouts} from './Purchases';
import {joined} from '../lib/format';
import {api, useMe} from '../lib/api';
import {useTitle} from '../lib/title';
import {useMemo, useState} from 'react';
import {inviteUrl} from '../lib/format';
import {InviteSheet, shareInvite} from './InviteSheet';
import {inviteOpen, type Invite, type UserSummary} from '@wc/shared';
import {
  ActionSheet,
  Avatar,
  Badge,
  Cell,
  copyText,
  Icon,
  ListSection,
  PageHead,
  SearchField,
  useResource,
  type SheetAction,
} from '@ex-operato/design-kit';

const ROLE_LABEL = {owner: 'Owner', admin: 'Admin', customer: 'Customer'} as const;

const usesLabel = (i: Invite) => (i.maxUses === null ? `${i.uses} joined` : `${i.uses} of ${i.maxUses} used`);

export default function Users() {
  useTitle('People');
  const {data: users} = useResource(() => api<UserSummary[]>('/users'));
  const invites = useResource(() => api<Invite[]>('/invites'));
  const me = useMe();
  const [creating, setCreating] = useState(false);
  const [picked, setPicked] = useState<Invite | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  const filtered = useMemo(() => (users ?? []).filter(u => u.username.toLowerCase().includes(q.toLowerCase().trim())), [users, q]);
  const staff = filtered.filter(u => u.role !== 'customer');
  const customers = filtered.filter(u => u.role === 'customer');
  const open = (invites.data ?? []).filter(inviteOpen);

  const actions = ((): SheetAction[] => {
    const i = picked;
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
            .then(() => invites.refetch())
            .catch(e => setError(e instanceof Error ? e.message : String(e)));
        },
      },
    ];
  })();

  const row = (u: UserSummary) => (
    <Cell
      key={u.id}
      lead={<Avatar name={u.username} size={32} />}
      title={u.username}
      detail={[`Joined ${joined(u.createdAt)}`, u.invite && `via “${u.invite}”`].filter(Boolean).join(' ')}
      value={
        <span className="badges">
          {u.stats.backedOut > 0 && <Badge tone="bad">{backouts(u.stats.backedOut)}</Badge>}
          {u.role === 'customer' && u.scopes.includes('canReserve') ? <Badge tone="ok">Trusted</Badge> : <span>{ROLE_LABEL[u.role]}</span>}
        </span>
      }
      chevron={u.id !== me?.id}
      href={u.id === me?.id ? undefined : `/manage/users/${u.id}`}
    />
  );

  return (
    <>
      <PageHead title="People" sub="Invite buyers, see who follows through, and decide who you trust.">
        {(users?.length ?? 0) > 8 && <SearchField value={q} onInput={setQ} placeholder="Search people" />}
      </PageHead>
      {error && <p className="dk-error">{error}</p>}

      <ListSection title="Invites" foot="Invite links let people join, even when sign-ups are invite only.">
        {open.map(i => (
          <Cell
            key={i.id}
            title={i.label || 'Invite link'}
            detail={[usesLabel(i), i.trusted && 'Joins as Trusted'].filter(Boolean).join(' · ')}
            chevron
            onClick={() => setPicked(i)}
          />
        ))}
        <Cell action lead={Icon.plus()} onClick={() => setCreating(true)}>
          New Invite Link
        </Cell>
      </ListSection>

      {users && (
        <>
          <ListSection title="Team">{staff.map(row)}</ListSection>
          <ListSection title="Customers" foot={customers.length ? 'Tap someone to see their purchases and trust them for holds.' : undefined}>
            {customers.length ? customers.map(row) : <Cell title={<span className="muted">No customers yet</span>} />}
          </ListSection>
        </>
      )}

      <ActionSheet open={!!picked} onClose={() => setPicked(null)} title={picked?.label || 'Invite link'} actions={actions} />
      <InviteSheet open={creating} onClose={() => setCreating(false)} onCreated={() => void invites.refetch()} />
    </>
  );
}
