import {api} from '../lib/api';
import {waLink} from '../lib/whatsapp';
import {Mark} from '../components/Mark';
import {useNavigate} from '@solidjs/router';
import {signIn, setSite} from '../lib/session';
import {createSignal, For, Match, onCleanup, onMount, Show, Switch} from 'solid-js';
import {applyTheme, Button, Cell, createAction, ListSection} from '@ex-operato/design-kit';
import {Credentials, CURRENCIES, SiteSettings, type Session, type SiteSettingsInput} from '@wc/shared';

const STEPS = ['Store', 'WhatsApp', 'Account'] as const;

const firstIssue = (r: {success: boolean; error?: {issues: {message: string}[]}}) =>
  r.success ? '' : (r.error?.issues[0]?.message ?? 'Check this step.');

export default function Setup() {
  const navigate = useNavigate();
  const [step, setStep] = createSignal(0);
  const [site, setSiteForm] = createSignal<SiteSettingsInput>({name: '', tagline: '', whatsapp: '', currency: 'USD', registration: true});
  const [admin, setAdmin] = createSignal({username: '', password: '', confirm: ''});
  const {busy, error, setError, run} = createAction();
  const edit = (k: keyof SiteSettingsInput) => (e: {currentTarget: {value: string}}) => {
    setError('');
    setSiteForm({...site(), [k]: e.currentTarget.value});
  };
  const editAdmin = (k: 'username' | 'password' | 'confirm') => (e: {currentTarget: {value: string}}) =>
    setAdmin({...admin(), [k]: e.currentTarget.value});

  onMount(() => applyTheme({variant: 'app'}));
  onCleanup(() => applyTheme({variant: 'site'}));
  document.title = 'Set Up Your Store';

  const check = (): string => {
    if (step() === 1) return firstIssue(SiteSettings.pick({name: true, tagline: true, currency: true}).safeParse(site()));
    if (step() === 2) return firstIssue(SiteSettings.pick({whatsapp: true}).safeParse(site()));
    if (step() === 3) {
      if (admin().password !== admin().confirm) return 'The passwords don’t match.';
      return firstIssue(Credentials.safeParse(admin()));
    }
    return '';
  };

  const next = (e?: SubmitEvent) => {
    e?.preventDefault();
    const problem = check();
    if (problem) return setError(problem);
    setError('');
    if (step() < 3) return setStep(step() + 1);
    void run(async () => {
      const s = await api<Session>('/install', {body: {site: site(), admin: {username: admin().username, password: admin().password}}});
      signIn(s);
      setSite({installed: true, ...SiteSettings.parse(site())});
      navigate('/manage?welcome=1', {replace: true});
    });
  };

  const back = () => {
    setError('');
    setStep(step() - 1);
  };

  return (
    <div class="setup">
      <form class="setup-card" onSubmit={next} novalidate>
        <Show when={step() > 0}>
          <div class="setup-bar">
            <button type="button" class="setup-back" onClick={back}>
              ‹ Back
            </button>
            <ol class="setup-steps" aria-label="Progress">
              <For each={STEPS}>
                {(label, i) => (
                  <li classList={{on: i() + 1 <= step()}} aria-current={i() + 1 === step() ? 'step' : undefined}>
                    <span class="sr">{label}</span>
                  </li>
                )}
              </For>
            </ol>
            <span />
          </div>
        </Show>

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
              <Cell label="Name">
                <input placeholder="Time Lab" value={site().name} onInput={edit('name')} autofocus required maxLength={60} />
              </Cell>
              <Cell label="Tagline">
                <input placeholder="Optional" value={site().tagline} onInput={edit('tagline')} maxLength={140} />
              </Cell>
              <Cell
                title="Currency"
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
              <Cell label="Number">
                <input
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  placeholder="+1 555 123 4567"
                  value={site().whatsapp}
                  onInput={edit('whatsapp')}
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
            <ListSection foot="Use at least 8 characters for your password.">
              <Cell label="Username">
                <input
                  autocomplete="username"
                  autocapitalize="none"
                  spellcheck={false}
                  value={admin().username}
                  onInput={editAdmin('username')}
                  autofocus
                />
              </Cell>
              <Cell label="Password">
                <input type="password" autocomplete="new-password" value={admin().password} onInput={editAdmin('password')} />
              </Cell>
              <Cell label="Verify">
                <input type="password" autocomplete="new-password" value={admin().confirm} onInput={editAdmin('confirm')} />
              </Cell>
            </ListSection>
          </Match>
        </Switch>

        <Show when={error()}>
          <p class="dk-error setup-error" role="alert">
            {error()}
          </p>
        </Show>
        <Button type="submit" block disabled={busy()}>
          {step() === 0 ? 'Get Started' : step() < 3 ? 'Continue' : busy() ? 'Setting Up…' : 'Create Store'}
        </Button>
      </form>
    </div>
  );
}
