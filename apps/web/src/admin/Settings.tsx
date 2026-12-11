import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {formatPhone, phoneInput, waLink} from '../lib/whatsapp';
import {holdLength} from '../lib/format';
import {setSite, store} from '../lib/session';
import {createSignal, For, Show} from 'solid-js';
import {PasswordSheet} from '../components/PasswordSheet';
import {Button, Cell, createAction, ListSection, PageHead, Segmented, Toggle} from '@ex-operato/design-kit';
import {
  CURRENCIES,
  HOLD_MINUTES,
  MAX_HOLDS,
  SiteSettings,
  type ReservationPolicy,
  type SignupPolicy,
  type Site,
  type SiteSettingsInput,
} from '@wc/shared';

const POLICIES: {value: ReservationPolicy; label: string}[] = [
  {value: 'off', label: 'Off'},
  {value: 'everyone', label: 'Everyone'},
  {value: 'approved', label: 'Trusted Buyers'},
];

const SIGNUPS: {value: SignupPolicy; label: string}[] = [
  {value: 'open', label: 'Anyone'},
  {value: 'invite', label: 'Invite Only'},
];

const policyFoot = (p: ReservationPolicy, minutes: number) =>
  p === 'off'
    ? 'Buyers message you on WhatsApp to buy. Nothing is held.'
    : `${p === 'everyone' ? 'Any signed-in buyer' : 'Buyers you mark Trusted in People'} can hold an available piece for ${holdLength(minutes).toLowerCase()}, up to ${MAX_HOLDS} at a time. Held pieces show as On Hold to everyone else.`;

export default function Settings() {
  useTitle(() => 'Settings');
  const s = store()!;
  const [form, setForm] = createSignal<SiteSettingsInput>({
    name: s.name,
    tagline: s.tagline,
    whatsapp: formatPhone(s.whatsapp),
    currency: s.currency,
    signup: s.signup,
    private: s.private,
    reservations: s.reservations,
    holdMinutes: s.holdMinutes,
  });
  const [saved, setSaved] = createSignal(false);
  const [password, setPassword] = createSignal(false);
  const {busy, error, run} = createAction();
  const edit = (k: keyof SiteSettingsInput) => (e: {currentTarget: {value: string}}) => {
    setSaved(false);
    setForm({...form(), [k]: e.currentTarget.value});
  };
  const patch = (next: Partial<SiteSettingsInput>) => {
    setSaved(false);
    setForm({...form(), ...next});
  };
  const policy = () => form().reservations ?? 'off';
  const minutes = () => form().holdMinutes ?? 10;
  const lengths = () => (HOLD_MINUTES.includes(minutes() as never) ? HOLD_MINUTES : [minutes(), ...HOLD_MINUTES]);
  const currencies = () => (CURRENCIES.includes(form().currency as never) ? CURRENCIES : [form().currency, ...CURRENCIES]);

  const save = (e: SubmitEvent) => {
    e.preventDefault();
    void run(async () => {
      const parsed = SiteSettings.safeParse(form());
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      setSite(await api<Site>('/site', {method: 'PUT', body: parsed.data}));
      setSaved(true);
    });
  };

  return (
    <>
      <form onSubmit={save} class="settings">
        <PageHead title="Settings" />
        <ListSection title="Store">
          <Cell label="Name">
            <input value={form().name} onInput={edit('name')} required maxLength={60} />
          </Cell>
          <Cell label="Tagline">
            <input value={form().tagline} onInput={edit('tagline')} placeholder="Optional" maxLength={140} />
          </Cell>
          <Cell
            title="Currency"
            trailing={
              <select aria-label="Currency" value={form().currency} onChange={edit('currency')}>
                <For each={currencies()}>{c => <option value={c}>{c}</option>}</For>
              </select>
            }
          />
        </ListSection>

        <ListSection
          title="WhatsApp"
          foot={
            <>
              Buy buttons open a chat with this number.{' '}
              <a href={waLink(form().whatsapp ?? '', 'Testing my store’s Buy button.')} target="_blank" rel="noopener">
                Send a test message
              </a>
            </>
          }
        >
          <Cell label="Number">
            <input type="tel" inputmode="tel" value={form().whatsapp} onInput={phoneInput(() => form().whatsapp ?? '', v => patch({whatsapp: v}))} required />
          </Cell>
        </ListSection>

        <ListSection
          title="Access"
          foot={
            form().private
              ? 'Only signed-in members can see your listings and photos. Bots and scrapers get nothing.'
              : 'Anyone can browse your store.'
          }
        >
          <Cell title="Members Only" trailing={<Toggle label="Members Only" checked={!!form().private} onChange={v => patch({private: v})} />} />
        </ListSection>

        <ListSection
          title="Sign-ups"
          foot={
            form().signup === 'invite'
              ? 'People join through invite links you create in People.'
              : form().private
                ? 'Anyone can create an account and see your store. Switch to Invite Only to keep it private.'
                : 'Anyone can create an account.'
          }
        >
          <Cell>
            <Segmented label="Sign-ups" value={form().signup ?? 'open'} options={SIGNUPS} onChange={v => patch({signup: v})} class="policy-seg" />
          </Cell>
        </ListSection>

        <ListSection title="Holds" foot={policyFoot(policy(), minutes())}>
          <Cell>
            <Segmented label="Who can hold pieces" value={policy()} options={POLICIES} onChange={v => patch({reservations: v})} class="policy-seg" />
          </Cell>
          <Show when={policy() !== 'off'}>
            <Cell
              title="Hold length"
              trailing={
                <select aria-label="Hold length" value={minutes()} onChange={e => patch({holdMinutes: Number(e.currentTarget.value)})}>
                  <For each={lengths()}>{m => <option value={m}>{holdLength(m)}</option>}</For>
                </select>
              }
            />
          </Show>
        </ListSection>

        <div class="settings-save">
          <Show when={error()}>
            <p class="dk-error">{error()}</p>
          </Show>
          <Button type="submit" disabled={busy()}>
            {busy() ? 'Saving…' : saved() ? 'Saved' : 'Save Changes'}
          </Button>
        </div>

        <ListSection title="Your Account">
          <Cell title="Change Password" chevron onClick={() => setPassword(true)} />
        </ListSection>
      </form>
      <PasswordSheet open={password()} onClose={() => setPassword(false)} />
    </>
  );
}
