import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {Mark} from '../components/Mark';
import {createSignal, Show} from 'solid-js';
import {signIn, store} from '../lib/session';
import {Credentials, isStaff, type Session} from '@wc/shared';
import {useLocation, useNavigate, useSearchParams} from '@solidjs/router';
import {AuthCard, Button, createAction, Field} from '@ex-operato/design-kit';

const safeNext = (next: string | undefined) => (next?.startsWith('/') && !next.startsWith('//') ? next : undefined);

export default function Auth(p: {invite?: string; gate?: boolean}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams<{next?: string}>();
  const {busy, error, setError, run} = createAction();
  const [username, setUsername] = createSignal('');
  const [password, setPassword] = createSignal('');
  const join = () => !!p.invite;
  const name = () => store()?.name ?? '';
  useTitle(() => (p.gate ? undefined : join() ? 'Create Account' : 'Sign In'));

  const home = (s: Session) => {
    if (join()) return '/';
    if (p.gate) return location.pathname === '/' && isStaff(s.user.role) ? '/manage' : undefined;
    return safeNext(params.next) ?? (isStaff(s.user.role) ? '/manage' : '/');
  };

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const creds = {username: username().trim(), password: password()};
    if (join()) {
      const check = Credentials.safeParse(creds);
      if (!check.success) return setError(check.error.issues[0].message);
    }
    void run(async () => {
      const s = await api<Session>(join() ? '/auth/register' : '/auth/login', {body: join() ? {...creds, invite: p.invite} : creds});
      signIn(s);
      const to = home(s);
      if (to) navigate(to, {replace: true});
    });
  };

  return (
    <AuthCard logo={<Mark />} title={join() ? `Join ${name()}` : name() || 'Sign In'} error={error()}>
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
          autocomplete={join() ? 'new-password' : 'current-password'}
          required
          value={password()}
          onInput={e => setPassword(e.currentTarget.value)}
        />
        <Button type="submit" block disabled={busy() || !username() || !password()}>
          {busy() ? (join() ? 'Creating…' : 'Signing In…') : join() ? 'Create Account' : 'Sign In'}
        </Button>
      </form>
      <Show when={join()}>
        <a class="auth-switch" href={`/login?next=${encodeURIComponent(`/i/${p.invite}`)}`}>
          I already have an account
        </a>
      </Show>
    </AuthCard>
  );
}
