import {me} from '../lib/api';
import {saved} from '../lib/saved';
import {holds} from '../lib/holds';
import {For, Show} from 'solid-js';
import {useTitle} from '../lib/title';
import {Navigate} from '@solidjs/router';
import {CardSkeletons, ListingCard} from '../components/ListingCard';
import {Button, Container, EmptyState, PageHead} from '@ex-operato/design-kit';

export default function Saved() {
  useTitle(() => 'Saved');
  return (
    <Show when={me() || me.loading} fallback={<Navigate href="/login?next=/saved" />}>
      <Container>
        <Show when={holds.latest?.length}>
          <PageHead title="On Hold" sub="Held for you. Message the store before your hold ends." />
          <div class="grid held-grid">
            <For each={holds.latest}>{l => <ListingCard listing={l} />}</For>
          </div>
        </Show>
        <PageHead title="Saved" sub="Pieces you’ve kept an eye on." />
        <Show
          when={saved.latest}
          fallback={
            <div class="grid">
              <CardSkeletons count={4} />
            </div>
          }
        >
          {list => (
            <Show
              when={list().length > 0}
              fallback={
                <EmptyState title="Nothing saved yet" action={<Button href="/">Browse the Catalog</Button>}>
                  Tap Save on any piece to keep it here.
                </EmptyState>
              }
            >
              <div class="grid">
                <For each={list()}>{l => <ListingCard listing={l} />}</For>
              </div>
            </Show>
          )}
        </Show>
      </Container>
    </Show>
  );
}
