import {api} from '../lib/api';
import {useLocation} from 'wouter';
import {Mark} from '../components/Mark';
import {signIn, setSite} from '../lib/session';
import {phoneInput, waLink} from '../lib/whatsapp';
import {useEffect, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {applyTheme, Button, Cell, cx, ListSection, useAction} from '@ex-operato/design-kit';
import {Credentials, CURRENCIES, SiteSettings, type Session, type SiteSettingsInput} from '@wc/shared';

const STEPS = ['Store', 'WhatsApp', 'Account'] as const;

type Parsed = {success: boolean; error?: {issues: {path: PropertyKey[]; message: string}[]}};

// First message per field, in field order.
const fieldIssues = (r: Parsed): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const i of r.success ? [] : (r.error?.issues ?? [])) out[String(i.path[0])] ??= i.message;
  return out;
};

export default function Setup() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState(0);
  const [site, setSiteForm] = useState<SiteSettingsInput>({name: '', whatsapp: '', currency: 'USD'});
  const [admin, setAdmin] = useState({username: '', password: '', confirm: ''});
  const {busy, error, setError, run} = useAction();
  const [showIssues, setShowIssues] = useState(false);
  const goTo = (n: number) => {
    setError('');
    setShowIssues(false);
    setStep(n);
  };
  const edit = (k: keyof SiteSettingsInput) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setError('');
    setSiteForm({...site, [k]: e.currentTarget.value});
  };
  const editAdmin = (k: 'username' | 'password' | 'confirm') => (e: ChangeEvent<HTMLInputElement>) =>
    setAdmin({...admin, [k]: e.currentTarget.value});

  useEffect(() => {
    applyTheme({variant: 'app'});
    document.title = 'Set Up Your Store';
    return () => applyTheme({variant: 'site'});
  }, []);

  const issues = ((): Record<string, string> => {
    if (step === 1) return fieldIssues(SiteSettings.pick({name: true, currency: true}).safeParse(site));
    if (step === 2) return fieldIssues(SiteSettings.pick({whatsapp: true}).safeParse(site));
    if (step === 3) {
      const out = fieldIssues(Credentials.safeParse(admin));
      if (!admin.confirm) out.confirm = 'Enter your password again.';
      else if (admin.password !== admin.confirm) out.confirm = 'The passwords don’t match.';
      return out;
    }
    return {};
  })();
  const incomplete = Object.keys(issues).length > 0;
  const bad = (k: string) => (showIssues && k in issues ? 'invalid' : undefined);
  const message = showIssues ? (Object.values(issues)[0] ?? '') : error;

  const form = useRef<HTMLFormElement>(null);
  const next = (e?: FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    if (incomplete) {
      setShowIssues(true);
      setTimeout(() => form.current?.querySelector<HTMLElement>('.dk-cell.invalid input, .dk-cell.invalid select')?.focus());
      return;
    }
    if (step < 3) return goTo(step + 1);
    void run(async () => {
      const s = await api<Session>('/install', {body: {site, admin: {username: admin.username, password: admin.password}}});
      signIn(s);
      setSite({installed: true, ...SiteSettings.parse(site)});
      navigate('/manage?welcome=1', {replace: true});
    });
  };

  return (
    <div className="setup">
      <form ref={form} className="setup-card" onSubmit={next} noValidate>
        <nav className={cx('setup-bar', step === 0 && 'hidden')} aria-hidden={step === 0}>
          <ol className="setup-steps" aria-label="Setup steps">
            {STEPS.map((label, i) => (
              <li key={label} className={cx(i + 1 < step && 'done', i + 1 === step && 'on')} aria-current={i + 1 === step ? 'step' : undefined}>
                {i + 1 < step && !busy ? (
                  <button type="button" onClick={() => goTo(i + 1)}>
                    {label}
                  </button>
                ) : (
                  label
                )}
              </li>
            ))}
          </ol>
        </nav>
        {step === 0 && (
          <div className="setup-hero">
            <Mark name={site.name || 'W'} size={88} />
            <h1>Welcome</h1>
            <p>Let’s set up your store. It takes about a minute, and you can change anything later.</p>
          </div>
        )}
        {step === 1 && (
          <>
            <div className="setup-head">
              <h1>Your Store</h1>
              <p>This is what buyers see at the top of every page.</p>
            </div>
            <ListSection>
              <Cell label="Name" className={bad('name')}>
                <input placeholder="Time Lab" value={site.name} onChange={edit('name')} autoFocus required maxLength={60} />
              </Cell>
              <Cell
                title="Currency"
                className={bad('currency')}
                trailing={
                  <select aria-label="Currency" value={site.currency} onChange={edit('currency')}>
                    {CURRENCIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                }
              />
            </ListSection>
          </>
        )}
        {step === 2 && (
          <>
            <div className="setup-head">
              <h1>WhatsApp</h1>
              <p>When a buyer taps Buy, WhatsApp opens a chat with this number, with the listing already filled in.</p>
            </div>
            <ListSection
              foot={
                <>
                  Include the country code.{' '}
                  {(site.whatsapp ?? '').replace(/\D/g, '').length >= 7 && (
                    <a href={waLink(site.whatsapp ?? '', 'Testing my store’s Buy button.')} target="_blank" rel="noopener">
                      Send a test message
                    </a>
                  )}
                </>
              }
            >
              <Cell label="Number" className={bad('whatsapp')}>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+1 (555) 123-4567"
                  value={site.whatsapp}
                  onChange={phoneInput(
                    () => site.whatsapp ?? '',
                    v => (setError(''), setSiteForm(f => ({...f, whatsapp: v}))),
                  )}
                  autoFocus
                />
              </Cell>
            </ListSection>
          </>
        )}
        {step === 3 && (
          <>
            <div className="setup-head">
              <h1>Owner Account</h1>
              <p>You’ll use this to manage listings, admins and settings.</p>
            </div>
            <ListSection>
              <Cell label="Username" className={bad('username')}>
                <input
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={admin.username}
                  onChange={editAdmin('username')}
                  autoFocus
                />
              </Cell>
              <Cell label="Password" className={bad('password')}>
                <input type="password" autoComplete="new-password" value={admin.password} onChange={editAdmin('password')} />
              </Cell>
              <Cell label="Verify" className={bad('confirm')}>
                <input type="password" autoComplete="new-password" value={admin.confirm} onChange={editAdmin('confirm')} />
              </Cell>
            </ListSection>
          </>
        )}

        {message && (
          <p className="dk-error setup-error" role="alert">
            {message}
          </p>
        )}
        <Button type="submit" block aria-disabled={busy || incomplete}>
          {step === 0 ? 'Get Started' : step < 3 ? 'Continue' : busy ? 'Setting Up…' : 'Create Store'}
        </Button>
      </form>
    </div>
  );
}
