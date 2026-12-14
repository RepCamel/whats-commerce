import {api} from '../lib/api';
import {useTitle} from '../lib/title';
import {Mark} from '../components/Mark';
import {useState, type FormEvent} from 'react';
import {signIn, useStore} from '../lib/session';
import {useLocation, useSearchParams} from 'wouter';
import {Credentials, isStaff, type Session} from '@wc/shared';
import {AuthCard, Button, Field, useAction} from '@ex-operato/design-kit';

const safeNext = (next: string | null) => (next?.startsWith('/') && !next.startsWith('//') ? next : undefined);

export default function Auth(p: {invite?: string; gate?: boolean}) {
  const [pathname, navigate] = useLocation();
  const [params] = useSearchParams();
  const {busy, error, setError, run} = useAction();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const join = !!p.invite;
  const name = useStore()?.name ?? '';
  useTitle(p.gate ? undefined : join ? 'Create Account' : 'Sign In');

  const home = (s: Session) => {
    if (join) return '/';
    if (p.gate) return pathname === '/' && isStaff(s.user.role) ? '/manage' : undefined;
    return safeNext(params.get('next')) ?? (isStaff(s.user.role) ? '/manage' : '/');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const creds = {username: username.trim(), password};
    if (join) {
      const check = Credentials.safeParse(creds);
      if (!check.success) return setError(check.error.issues[0].message);
    }
    void run(async () => {
      const s = await api<Session>(join ? '/auth/register' : '/auth/login', {body: join ? {...creds, invite: p.invite} : creds});
      signIn(s);
      const to = home(s);
      if (to) navigate(to, {replace: true});
    });
  };

  return (
    <AuthCard logo={<Mark />} title={join ? `Join ${name}` : name || 'Sign In'} error={error}>
      <form className="auth-form" onSubmit={submit}>
        <Field
          name="username"
          placeholder="Username"
          aria-label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          autoFocus
          value={username}
          onChange={e => setUsername(e.currentTarget.value)}
        />
        <Field
          name="password"
          type="password"
          placeholder="Password"
          aria-label="Password"
          autoComplete={join ? 'new-password' : 'current-password'}
          required
          value={password}
          onChange={e => setPassword(e.currentTarget.value)}
        />
        <Button type="submit" block disabled={busy || !username || !password}>
          {busy ? (join ? 'Creating…' : 'Signing In…') : join ? 'Create Account' : 'Sign In'}
        </Button>
      </form>
      {join && (
        <a className="auth-switch" href={`/login?next=${encodeURIComponent(`/i/${p.invite}`)}`}>
          I already have an account
        </a>
      )}
    </AuthCard>
  );
}
