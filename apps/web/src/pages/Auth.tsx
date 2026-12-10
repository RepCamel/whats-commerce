import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {Mark} from '../components/Mark';
import {createSignal, Show} from 'solid-js';
import {signIn, store} from '../lib/session';
import {useNavigate, useSearchParams} from '@solidjs/router';
import {Credentials, isStaff, type Session} from '@wc/shared';
import {AuthCard, Button, createAction, Field} from '@ex-operato/design-kit';

const safeNext = (next: string | undefined) => (next?.startsWith('/') && !next.startsWith('//') ? next : undefined);

export default function Auth(p: {mode: 'login' | 'register'; invite?: string}) {
  const navigate = useNavigate();
  const [params] = useSearchParams<{next?: string}>();
  const {busy, error, setError, run} = createAction();
  const [username, setUsername] = createSignal('');
  const [password, setPassword] = createSignal('');
  const login = () => p.mode === 'login';
  const closed = () => !login() && !p.invite && store()?.signup === 'invite';
  const open = () => store()?.signup !== 'invite';
  useTitle(() => (login() ? 'Sign In' : 'Create Account'));

  const next = () => (p.invite ? `/i/${p.invite}` : params.next);
  const swap = () => `${login() ? '/register' : '/login'}${next() ? `?next=${encodeURIComponent(next()!)}` : ''}`;

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const creds = {username: username().trim(), password: password()};
    if (!login()) {
      const check = Credentials.safeParse(creds);
      if (!check.success) return setError(check.error.issues[0].message);
    }
    void run(async () => {
      const s = await api<Session>(login() ? '/auth/login' : '/auth/register', {body: login() ? creds : {...creds, invite: p.invite}});
      signIn(s);
      navigate((p.invite ? '/' : safeNext(params.next)) ?? (isStaff(s.user.role) ? '/manage' : '/'), {replace: true});
    });
  };

  return (
    <AuthCard
      logo={<Mark />}
      title={login() ? 'Sign In' : 'Create Account'}
      lede={
        login()
          ? `Welcome back to ${store()?.name ?? 'the store'}.`
          : p.invite
            ? `You’re invited to ${store()?.name ?? 'the store'}. Pick a username and password. Nothing else needed.`
            : 'Save the pieces you love. Just a username and password.'
      }
      error={error()}
    >
      <Show
        when={!closed()}
        fallback={
          <>
            <p class="auth-note">Joining is by invite. Ask the store for an invite link.</p>
            <Button href="/login" variant="gray" block>
              Sign In Instead
            </Button>
          </>
        }
      >
        <form class="auth-form" onSubmit={submit}>
          <Field
            name="username"
            placeholder="Username"
            aria-label="Username"
            autocomplete="username"
            autocapitalize="none"
            spellcheck={false}
            required
            autofocus
            value={username()}
            onInput={e => setUsername(e.currentTarget.value)}
          />
          <Field
            name="password"
            type="password"
            placeholder="Password"
            aria-label="Password"
            autocomplete={login() ? 'current-password' : 'new-password'}
            required
            value={password()}
            onInput={e => setPassword(e.currentTarget.value)}
          />
          <Button type="submit" block disabled={busy() || !username() || !password()}>
            {busy() ? (login() ? 'Signing In…' : 'Creating…') : login() ? 'Sign In' : 'Create Account'}
          </Button>
        </form>
        <Show when={login() ? open() : true}>
          <p class="auth-switch">
            {login() ? 'New here? ' : 'Have an account? '}
            <a href={swap()}>{login() ? 'Create an account' : 'Sign in'}</a>
          </p>
        </Show>
      </Show>
      <a class="auth-back" href="/">
        Back to {store()?.name ?? 'store'}
      </a>
    </AuthCard>
  );
}
