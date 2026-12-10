import {store} from '../lib/session';
import {useTitle} from '../lib/title';
import {useLocation} from '@solidjs/router';
import {Button, Container, EmptyState} from '@ex-operato/design-kit';

export default function MembersOnly() {
  useTitle(() => undefined);
  const location = useLocation();
  return (
    <Container>
      <EmptyState title="Members Only" action={<Button href={`/login?next=${encodeURIComponent(location.pathname)}`}>Sign In</Button>}>
        {store()?.name ?? 'This store'} is open to members. Sign in, or open the invite link the store sent you.
      </EmptyState>
    </Container>
  );
}
