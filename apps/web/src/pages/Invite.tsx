import Auth from './Auth';
import {store} from '../lib/session';
import {useTitle} from '../lib/title';
import {Mark} from '../components/Mark';
import {api, me, setMe} from '../lib/api';
import {useNavigate, useParams} from '@solidjs/router';
import {createResource, Match, Switch} from 'solid-js';
import {hasScope, type InvitePreview, type Me} from '@wc/shared';
import {AuthCard, Button, createAction} from '@ex-operato/design-kit';

export default function Invite() {
  useTitle(() => 'Invite');
  const params = useParams<{code: string}>();
  const navigate = useNavigate();
  const [invite] = createResource(
    () => params.code,
    code => api<InvitePreview>(`/invites/code/${encodeURIComponent(code)}`),
  );
  const {busy, error, run} = createAction();
  const name = () => store()?.name ?? 'the store';
  const upgrade = () => !!invite()?.trusted && !hasScope(me(), 'canReserve');

  const accept = () =>
    run(async () => {
      setMe(await api<Me>(`/invites/code/${encodeURIComponent(params.code)}/accept`, {method: 'POST'}));
      navigate('/', {replace: true});
    });

  return (
    <Switch>
      <Match when={invite.loading || me.loading}>{null}</Match>
      <Match when={!invite()?.valid}>
        <AuthCard logo={<Mark />} title="Invite Expired" lede={`This link isn’t valid anymore. Ask ${name()} for a new one.`}>
          <Button href={'/login'} variant="gray" block>
            Sign In
          </Button>
        </AuthCard>
      </Match>
      <Match when={!me()}>
        <Auth mode="register" invite={params.code} />
      </Match>
      <Match when={upgrade()}>
        <AuthCard
          logo={<Mark />}
          title="You’re Trusted"
          lede={`${name()} invited you as a trusted buyer. You’ll be able to hold pieces.`}
          error={error()}
        >
          <Button block disabled={busy()} onClick={() => void accept()}>
            Accept Invite
          </Button>
        </AuthCard>
      </Match>
      <Match when={me()}>
        <AuthCard logo={<Mark />} title="You’re Already In" lede={`You’re signed in to ${name()} as ${me()!.username}.`}>
          <Button href="/" block>
            Browse the Store
          </Button>
        </AuthCard>
      </Match>
    </Switch>
  );
}
