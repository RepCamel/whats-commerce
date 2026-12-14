import {Redirect} from 'wouter';
import {saved} from '../lib/saved';
import {holds} from '../lib/holds';
import {useAuth} from '../lib/api';
import {useTitle} from '../lib/title';
import {CardSkeletons, ListingCard} from '../components/ListingCard';
import {Button, Container, EmptyState, PageHead} from '@ex-operato/design-kit';

export default function Saved() {
  useTitle('Saved');
  const me = useAuth(s => s.me);
  const meLoading = useAuth(s => s.meLoading);
  const held = holds(s => s.data);
  const list = saved(s => s.data);
  if (!me && !meLoading) return <Redirect to="/login?next=/saved" />;
  return (
    <Container>
      {!!held?.length && (
        <>
          <PageHead title="On Hold" sub="Held for you. Message the store before your hold ends." />
          <div className="grid held-grid">
            {held.map(l => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </>
      )}
      <PageHead title="Saved" sub="Pieces you’ve kept an eye on." />
      {!list ? (
        <div className="grid">
          <CardSkeletons count={4} />
        </div>
      ) : list.length > 0 ? (
        <div className="grid">
          {list.map(l => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing saved yet" action={<Button href="/">Browse the Catalog</Button>}>
          Tap Save on any piece to keep it here.
        </EmptyState>
      )}
    </Container>
  );
}
