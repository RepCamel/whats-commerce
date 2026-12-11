import {api} from '../lib/api';
import {phoneInput, waLink} from '../lib/whatsapp';
import {Mark} from '../components/Mark';
import {useNavigate} from '@solidjs/router';
import {signIn, setSite} from '../lib/session';
import {createSignal, For, Match, onCleanup, onMount, Show, Switch} from 'solid-js';
import {applyTheme, Button, Cell, createAction, ListSection} from '@ex-operato/design-kit';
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
  const navigate = useNavigate();
  const [step, setStep] = createSignal(0);
  const [site, setSiteForm] = createSignal<SiteSettingsInput>({name: '', tagline: '', whatsapp: '', currency: 'USD'});
  const [admin, setAdmin] = createSignal({username: '', password: '', confirm: ''});
  const {busy, error, setError, run} = createAction();
  const [showIssues, setShowIssues] = createSignal(false);
  const goTo = (n: number) => {
    setError('');
    setShowIssues(false);
    setStep(n);
  };
  const edit = (k: keyof SiteSettingsInput) => (e: {currentTarget: {value: string}}) => {
    setError('');
    setSiteForm({...site(), [k]: e.currentTarget.value});
  };
  const editAdmin = (k: 'username' | 'password' | 'confirm') => (e: {currentTarget: {value: string}}) =>
    setAdmin({...admin(), [k]: e.currentTarget.value});

  onMount(() => applyTheme({variant: 'app'}));
  onCleanup(() => applyTheme({variant: 'site'}));
  document.title = 'Set Up Your Store';

  const issues = (): Record<string, string> => {
    if (step() === 1) return fieldIssues(SiteSettings.pick({name: true, tagline: true, currency: true}).safeParse(site()));
    if (step() === 2) return fieldIssues(SiteSettings.pick({whatsapp: true}).safeParse(site()));
    if (step() === 3) {
      const out = fieldIssues(Credentials.safeParse(admin()));
      if (!admin().confirm) out.confirm = 'Enter your password again.';
      else if (admin().password !== admin().confirm) out.confirm = 'The passwords don’t match.';
      return out;
    }
    return {};
  };
  const incomplete = () => Object.keys(issues()).length > 0;
  const bad = (k: string) => (showIssues() && k in issues() ? 'invalid' : undefined);
  const message = () => (showIssues() ? (Object.values(issues())[0] ?? '') : error());

  let form!: HTMLFormElement;
  const next = (e?: SubmitEvent) => {
    e?.preventDefault();
    if (busy()) return;
    if (incomplete()) {
      setShowIssues(true);
      form.querySelector<HTMLElement>('.dk-cell.invalid input, .dk-cell.invalid select')?.focus();
      return;
    }
    if (step() < 3) return goTo(step() + 1);
    void run(async () => {
      const s = await api<Session>('/install', {body: {site: site(), admin: {username: admin().username, password: admin().password}}});
      signIn(s);
      setSite({installed: true, ...SiteSettings.parse(site())});
      navigate('/manage?welcome=1', {replace: true});
    });
  };

  return (
    <div class="setup">
      <form ref={form} class="setup-card" onSubmit={next} novalidate>
        <nav class="setup-bar" classList={{hidden: step() === 0}} aria-hidden={step() === 0}>
          <ol class="setup-steps" aria-label="Setup steps">
            <For each={STEPS}>
              {(label, i) => (
                <li classList={{done: i() + 1 < step(), on: i() + 1 === step()}} aria-current={i() + 1 === step() ? 'step' : undefined}>
                  <Show when={i() + 1 < step() && !busy()} fallback={label}>
                    <button type="button" onClick={() => goTo(i() + 1)}>
                      {label}
                    </button>
                  </Show>
                </li>
              )}
            </For>
          </ol>
        </nav>
        <Switch>
          <Match when={step() === 0}>
            <div class="setup-hero">
              <Mark name={site().name || 'W'} size={88} />
              <h1>Welcome</h1>
              <p>Let’s set up your store. It takes about a minute, and you can change anything later.</p>
            </div>
          </Match>
          <Match when={step() === 1}>
            <div class="setup-head">
              <h1>Your Store</h1>
              <p>This is what buyers see at the top of every page.</p>
            </div>
            <ListSection>
              <Cell label="Name" class={bad('name')}>
                <input placeholder="Time Lab" value={site().name} onInput={edit('name')} autofocus required maxLength={60} />
              </Cell>
              <Cell label="Tagline" class={bad('tagline')}>
                <input placeholder="Optional" value={site().tagline} onInput={edit('tagline')} maxLength={140} />
              </Cell>
              <Cell
                title="Currency"
                class={bad('currency')}
                trailing={
                  <select aria-label="Currency" value={site().currency} onChange={edit('currency')}>
                    <For each={CURRENCIES}>{c => <option value={c}>{c}</option>}</For>
                  </select>
                }
              />
            </ListSection>
          </Match>
          <Match when={step() === 2}>
            <div class="setup-head">
              <h1>WhatsApp</h1>
              <p>When a buyer taps Buy, WhatsApp opens a chat with this number, with the listing already filled in.</p>
            </div>
            <ListSection
              foot={
                <>
                  Include the country code.{' '}
                  <Show when={(site().whatsapp ?? '').replace(/\D/g, '').length >= 7}>
                    <a href={waLink(site().whatsapp ?? '', 'Testing my store’s Buy button.')} target="_blank" rel="noopener">
                      Send a test message
                    </a>
                  </Show>
                </>
              }
            >
              <Cell label="Number" class={bad('whatsapp')}>
                <input
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  placeholder="+1 (555) 123-4567"
                  value={site().whatsapp}
                  onInput={phoneInput(
                    () => site().whatsapp ?? '',
                    v => (setError(''), setSiteForm({...site(), whatsapp: v})),
                  )}
                  autofocus
                />
              </Cell>
            </ListSection>
          </Match>
          <Match when={step() === 3}>
            <div class="setup-head">
              <h1>Owner Account</h1>
              <p>You’ll use this to manage listings, admins and settings.</p>
            </div>
            <ListSection>
              <Cell label="Username" class={bad('username')}>
                <input
                  autocomplete="username"
                  autocapitalize="none"
                  spellcheck={false}
                  value={admin().username}
                  onInput={editAdmin('username')}
                  autofocus
                />
              </Cell>
              <Cell label="Password" class={bad('password')}>
                <input type="password" autocomplete="new-password" value={admin().password} onInput={editAdmin('password')} />
              </Cell>
              <Cell label="Verify" class={bad('confirm')}>
                <input type="password" autocomplete="new-password" value={admin().confirm} onInput={editAdmin('confirm')} />
              </Cell>
            </ListSection>
          </Match>
        </Switch>

        <Show when={message()}>
          <p class="dk-error setup-error" role="alert">
            {message()}
          </p>
        </Show>
        <Button type="submit" block aria-disabled={busy() || incomplete()}>
          {step() === 0 ? 'Get Started' : step() < 3 ? 'Continue' : busy() ? 'Setting Up…' : 'Create Store'}
        </Button>
      </form>
    </div>
  );
}
