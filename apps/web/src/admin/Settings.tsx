import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {holdLength} from '../lib/format';
import {setSite, store} from '../lib/session';
import {PasswordSheet} from '../components/PasswordSheet';
import {formatPhone, phoneInput, waLink} from '../lib/whatsapp';
import {useState, type ChangeEvent, type FormEvent} from 'react';
import {Button, Cell, ListSection, PageHead, Segmented, useAction} from '@ex-operato/design-kit';
import {CURRENCIES, HOLD_MINUTES, MAX_HOLDS, SiteSettings, type ReservationPolicy, type Site, type SiteSettingsInput} from '@wc/shared';

const POLICIES: {value: ReservationPolicy; label: string}[] = [
  {value: 'off', label: 'Off'},
  {value: 'everyone', label: 'Everyone'},
  {value: 'approved', label: 'Trusted Buyers'},
];

const policyFoot = (p: ReservationPolicy, minutes: number) =>
  p === 'off'
    ? 'Buyers message you on WhatsApp to buy. Nothing is held.'
    : `${p === 'everyone' ? 'Any signed-in buyer' : 'Buyers you mark Trusted in People'} can hold an available piece for ${holdLength(minutes).toLowerCase()}, up to ${MAX_HOLDS} at a time. Held pieces show as On Hold to everyone else.`;

export default function Settings() {
  useTitle('Settings');
  const [form, setForm] = useState<SiteSettingsInput>(() => {
    const s = store()!;
    return {name: s.name, whatsapp: formatPhone(s.whatsapp), currency: s.currency, reservations: s.reservations, holdMinutes: s.holdMinutes};
  });
  const [saved, setSaved] = useState(false);
  const [password, setPassword] = useState(false);
  const {busy, error, run} = useAction();
  const edit = (k: keyof SiteSettingsInput) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setSaved(false);
    setForm({...form, [k]: e.currentTarget.value});
  };
  const patch = (next: Partial<SiteSettingsInput>) => {
    setSaved(false);
    setForm(f => ({...f, ...next}));
  };
  const policy = form.reservations ?? 'off';
  const minutes = form.holdMinutes ?? 10;
  const lengths = HOLD_MINUTES.includes(minutes as never) ? HOLD_MINUTES : [minutes, ...HOLD_MINUTES];
  const currencies = CURRENCIES.includes(form.currency as never) ? CURRENCIES : [form.currency, ...CURRENCIES];

  const save = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const parsed = SiteSettings.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      setSite(await api<Site>('/site', {method: 'PUT', body: parsed.data}));
      setSaved(true);
    });
  };

  return (
    <>
      <form onSubmit={save} className="settings">
        <PageHead title="Settings" />
        <ListSection title="Store">
          <Cell label="Name">
            <input value={form.name} onChange={edit('name')} required maxLength={60} />
          </Cell>
          <Cell
            title="Currency"
            trailing={
              <select aria-label="Currency" value={form.currency} onChange={edit('currency')}>
                {currencies.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            }
          />
        </ListSection>

        <ListSection
          title="WhatsApp"
          foot={
            <>
              Buy buttons open a chat with this number.{' '}
              <a href={waLink(form.whatsapp ?? '', 'Testing my store’s Buy button.')} target="_blank" rel="noopener">
                Send a test message
              </a>
            </>
          }
        >
          <Cell label="Number">
            <input
              type="tel"
              inputMode="tel"
              value={form.whatsapp}
              onChange={phoneInput(
                () => form.whatsapp ?? '',
                v => patch({whatsapp: v}),
              )}
              required
            />
          </Cell>
        </ListSection>

        <ListSection title="Holds" foot={policyFoot(policy, minutes)}>
          <Cell>
            <Segmented
              label="Who can hold pieces"
              value={policy}
              options={POLICIES}
              onChange={v => patch({reservations: v})}
              className="policy-seg"
            />
          </Cell>
          {policy !== 'off' && (
            <Cell
              title="Hold length"
              trailing={
                <select aria-label="Hold length" value={minutes} onChange={e => patch({holdMinutes: Number(e.currentTarget.value)})}>
                  {lengths.map(m => (
                    <option key={m} value={m}>
                      {holdLength(m)}
                    </option>
                  ))}
                </select>
              }
            />
          )}
        </ListSection>

        <div className="settings-save">
          {error && <p className="dk-error">{error}</p>}
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving…' : saved ? 'Saved' : 'Save Changes'}
          </Button>
        </div>

        <ListSection title="Your Account">
          <Cell title="Change Password" chevron onClick={() => setPassword(true)} />
        </ListSection>
      </form>
      <PasswordSheet open={password} onClose={() => setPassword(false)} />
    </>
  );
}
