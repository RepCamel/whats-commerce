import {api} from '../lib/api';
import {store} from '../lib/session';
import {waLink} from '../lib/whatsapp';
import {inviteUrl} from '../lib/format';
import {createSignal, Show} from 'solid-js';
import type {Invite, InviteInput} from '@wc/shared';
import {Button, Cell, CopyCell, createAction, ListSection, Segmented, Sheet, Toggle} from '@ex-operato/design-kit';

const USES = [
  {value: 'one', label: 'One Person'},
  {value: 'many', label: 'Anyone With Link'},
] as const;

export const shareInvite = (i: Invite) => waLink('', `You’re invited to ${store()?.name ?? 'our store'}. Tap to join:\n${inviteUrl(i.code)}`);

export function InviteSheet(p: {open: boolean; onClose: () => void; onCreated: () => void}) {
  const [form, setForm] = createSignal<InviteInput>({label: '', trusted: false, maxUses: 1});
  const [made, setMade] = createSignal<Invite | null>(null);
  const {busy, error, run} = createAction();

  const close = () => {
    setMade(null);
    setForm({label: '', trusted: false, maxUses: 1});
    p.onClose();
  };

  const create = () =>
    run(async () => {
      setMade(await api<Invite>('/invites', {body: form()}));
      p.onCreated();
    });

  return (
    <Sheet
      open={p.open}
      width={520}
      title={made() ? 'Invite Ready' : 'New Invite'}
      onClose={close}
      locked={busy()}
      done={
        <Show
          when={!made()}
          fallback={
            <button type="button" onClick={close}>
              Done
            </button>
          }
        >
          <button type="button" disabled={busy()} onClick={() => void create()}>
            Create
          </button>
        </Show>
      }
    >
      <Show
        when={made()}
        fallback={
          <form
            onSubmit={e => {
              e.preventDefault();
              void create();
            }}
          >
            <ListSection title="Who’s it for?" foot="Only you see this. It shows on their profile.">
              <Cell>
                <input
                  placeholder="Optional, like Mike from Reddit"
                  value={form().label}
                  maxLength={60}
                  onInput={e => setForm({...form(), label: e.currentTarget.value})}
                />
              </Cell>
            </ListSection>
            <ListSection foot={form().trusted ? 'They can hold pieces as soon as they join.' : 'You can make them trusted later.'}>
              <Cell
                title="Join as Trusted"
                trailing={<Toggle label="Join as Trusted" checked={!!form().trusted} onChange={v => setForm({...form(), trusted: v})} />}
              />
            </ListSection>
            <ListSection
              title="Uses"
              foot={form().maxUses === 1 ? 'The link stops working after one person joins.' : 'Anyone with the link can join until you revoke it.'}
            >
              <Cell>
                <Segmented
                  label="Uses"
                  value={form().maxUses === 1 ? 'one' : 'many'}
                  options={USES}
                  onChange={v => setForm({...form(), maxUses: v === 'one' ? 1 : null})}
                  class="status-seg"
                />
              </Cell>
            </ListSection>
            <Show when={error()}>
              <p class="dk-error editor-msg">{error()}</p>
            </Show>
            <button hidden />
          </form>
        }
      >
        {i => (
          <>
            <ListSection foot="Send it in WhatsApp. Opening it lets them create an account.">
              <CopyCell label="Link" value={inviteUrl(i().code)} />
            </ListSection>
            <div class="review-actions">
              <Button block href={shareInvite(i())} target="_blank" rel="noopener" class="buy">
                Send on WhatsApp
              </Button>
            </div>
          </>
        )}
      </Show>
    </Sheet>
  );
}
