import Auth from './Auth';
import {useTitle} from '../lib/title';
import {useStore} from '../lib/session';
import {Mark} from '../components/Mark';
import {useLocation, useParams} from 'wouter';
import {api, setMe, useAuth} from '../lib/api';
import {hasScope, type InvitePreview, type Me} from '@wc/shared';
import {AuthCard, Button, useAction, useResource} from '@ex-operato/design-kit';

export default function Invite() {
  useTitle('Invite');
  const {code} = useParams<{code: string}>();
  const [, navigate] = useLocation();
  const invite = useResource(code, c => api<InvitePreview>(`/invites/code/${encodeURIComponent(c)}`));
  const me = useAuth(s => s.me);
  const meLoading = useAuth(s => s.meLoading);
  const {busy, error, run} = useAction();
  const name = useStore()?.name ?? 'the store';
  const upgrade = !!invite.data?.trusted && !hasScope(me, 'canReserve');

  const accept = () =>
    run(async () => {
      setMe(await api<Me>(`/invites/code/${encodeURIComponent(code)}/accept`, {method: 'POST'}));
      navigate('/', {replace: true});
    });

  if (invite.loading || meLoading) return null;
  if (!invite.data?.valid)
    return (
      <AuthCard logo={<Mark />} title="Invite Expired" lede={`This link isn’t valid anymore. Ask ${name} for a new one.`}>
        <Button href="/login" variant="gray" block>
          Sign In
        </Button>
      </AuthCard>
    );
  if (!me) return <Auth invite={code} />;
  if (upgrade)
    return (
      <AuthCard logo={<Mark />} title="You’re Trusted" lede={`${name} invited you as a trusted buyer. You’ll be able to hold pieces.`} error={error}>
        <Button block disabled={busy} onClick={() => void accept()}>
          Accept Invite
        </Button>
      </AuthCard>
    );
  return (
    <AuthCard logo={<Mark />} title="You’re Already In" lede={`You’re signed in to ${name} as ${me.username}.`}>
      <Button href="/" block>
        Browse the Store
      </Button>
    </AuthCard>
  );
}
