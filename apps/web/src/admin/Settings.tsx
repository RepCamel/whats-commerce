import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {waLink} from '../lib/whatsapp';
import {setSite, store} from '../lib/session';
import {createSignal, For, Show} from 'solid-js';
import {PasswordSheet} from '../components/PasswordSheet';
import {CURRENCIES, SiteSettings, type Site, type SiteSettingsInput} from '@wc/shared';
import {Button, Cell, createAction, ListSection, PageHead, Toggle} from '@ex-operato/design-kit';

export default function Settings() {
  useTitle(() => 'Settings');
  const s = store()!;
  const [form, setForm] = createSignal<SiteSettingsInput>({
    name: s.name,
    tagline: s.tagline,
    whatsapp: s.whatsapp,
    currency: s.currency,
    registration: s.registration,
  });
  const [saved, setSaved] = createSignal(false);
  const [password, setPassword] = createSignal(false);
  const {busy, error, run} = createAction();
  const edit = (k: keyof SiteSettingsInput) => (e: {currentTarget: {value: string}}) => {
    setSaved(false);
    setForm({...form(), [k]: e.currentTarget.value});
  };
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
            <input type="tel" inputmode="tel" value={form().whatsapp} onInput={edit('whatsapp')} required />
          </Cell>
        </ListSection>

        <ListSection title="Accounts" foot="When off, only people who already have an account can sign in.">
          <Cell
            title="Allow sign-ups"
            trailing={
              <Toggle
                label="Allow sign-ups"
                checked={form().registration ?? true}
                onChange={v => {
                  setSaved(false);
                  setForm({...form(), registration: v});
                }}
              />
            }
          />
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
