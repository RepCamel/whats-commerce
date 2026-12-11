import {me} from '../lib/api';
import {Glyph} from '../lib/icons';
import {useNow} from '../lib/clock';
import {useTitle} from '../lib/title';
import {api, ApiError} from '../lib/api';
import {purchaseUrl} from '../lib/format';
import {refetchHolds} from '../lib/holds';
import {Gallery} from '../components/Gallery';
import {isSaved, toggleSaved} from '../lib/saved';
import {buyMessage, waLink} from '../lib/whatsapp';
import {cached, refetchCatalog} from '../lib/catalog';
import {useNavigate, useParams} from '@solidjs/router';
import {holdsOffered, staff, store} from '../lib/session';
import {KIND_LABEL, listingTitle, specRows, type Listing} from '@wc/shared';
import {createEffect, createResource, createSignal, For, Show} from 'solid-js';
import {Badge, Button, Container, copyText, createAction, EmptyState} from '@ex-operato/design-kit';
import {clockTime, holdLength, listingUrl, money, specLine, stateOf, STATUS_LABEL, STATUS_TONE, timeLeft} from '../lib/format';

function Specs(p: {l: Listing}) {
  const rows = () =>
    [
      ['Type', p.l.kind === 'watch' ? '' : KIND_LABEL[p.l.kind]],
      ['Brand', p.l.brand],
      ['Model', p.l.model],
      ...specRows(p.l).map(r => [r.label, r.value]),
      ['Factory', p.l.factory],
      ['Version', p.l.version],
      ['Price', money(p.l.price)],
      ['Status', STATUS_LABEL[stateOf(p.l)]],
    ].filter(([, v]) => v);
  return (
    <dl class="specs">
      <For each={rows()}>
        {([k, v]) => (
          <div>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        )}
      </For>
    </dl>
  );
}

function Detail(p: {l: Listing; onChange: (l: Listing) => void; onExpire: () => void}) {
  const navigate = useNavigate();
  const now = useNow();
  const hold = createAction();
  const [shared, setShared] = createSignal(false);
  const sold = () => p.l.status === 'sold';
  const state = () => stateOf(p.l);
  const mine = () => !!p.l.hold?.mine;
  const login = () => navigate(`/login?next=${encodeURIComponent(`/w/${p.l.id}`)}`);

  let lapsed = '';
  createEffect(() => {
    const until = p.l.hold?.until;
    if (until && until !== lapsed && Date.parse(until) <= now()) {
      lapsed = until;
      p.onExpire();
    }
  });

  const setHold = (method: 'POST' | 'DELETE') => {
    if (!me()) return login();
    void hold.run(async () => {
      p.onChange(await api<Listing>(`/listings/${p.l.id}/hold`, {method}));
      void refetchHolds();
      void refetchCatalog();
    });
  };
  const url = () => listingUrl(p.l.id);
  const number = () => store()?.whatsapp ?? '';
  const [fresh, setFresh] = createSignal(crypto.randomUUID());
  const tracked = () => !!me() && !staff() && !sold();
  const ref = () => p.l.purchase ?? fresh();
  const buy = () =>
    sold()
      ? waLink(number(), `Hi! I saw the ${listingTitle(p.l)} has sold. Do you have anything similar?\n\n${url()}`)
      : waLink(number(), buyMessage(p.l, url(), tracked() ? purchaseUrl(ref()) : undefined));
  const track = () => {
    if (!tracked()) return;
    const id = ref();
    void api('/purchases', {body: {id, listingId: p.l.id}, keepalive: true}).catch(() => {});
    if (!p.l.purchase) {
      setTimeout(() => {
        p.onChange({...p.l, purchase: id});
        setFresh(crypto.randomUUID());
      });
    }
  };

  const share = async (e: MouseEvent) => {
    const data = {title: listingTitle(p.l), url: url()};
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share(data).catch(() => {});
    if (await copyText(url(), e.currentTarget as HTMLElement)) {
      setShared(true);
      setTimeout(() => setShared(false), 1600);
    }
  };

  const save = () => {
    if (!me()) return login();
    void toggleSaved(p.l).catch(() => {});
  };

  return (
    <div class="pdp">
      <Gallery photos={p.l.photos} alt={listingTitle(p.l)} />
      <div class="pdp-info">
        <span class="pdp-brand">{p.l.brand}</span>
        <h1>{p.l.model}</h1>
        <Show when={specLine(p.l)}>
          <p class="pdp-spec">{specLine(p.l)}</p>
        </Show>
        <div class="pdp-price">
          <span>{money(p.l.price)}</span>
          <Show when={state() !== 'available' && !mine()}>
            <Badge tone={STATUS_TONE[state()]}>{STATUS_LABEL[state()]}</Badge>
          </Show>
        </div>

        <Show when={mine() && p.l.hold}>
          {h => (
            <div class="hold-mine" role="status">
              <div class="hold-head">
                <b>Held for you</b>
                <span>{timeLeft(h().until, now())}</span>
              </div>
              <p>Message us before {clockTime(h().until)} to buy it. After that it goes back on sale.</p>
            </div>
          )}
        </Show>

        <Button href={buy()} onClick={track} target="_blank" rel="noopener" block class={sold() ? 'buy sold' : 'buy'} icon={Glyph.whatsapp()}>
          {sold() ? 'Ask About Similar Pieces' : state() === 'available' || mine() ? 'Buy on WhatsApp' : 'Ask on WhatsApp'}
        </Button>
        <Show when={state() === 'available' && holdsOffered()}>
          <Button variant="gray" block class="hold-btn" disabled={hold.busy()} onClick={() => setHold('POST')}>
            Hold for {holdLength(store()!.holdMinutes)}
          </Button>
        </Show>
        <Show when={mine()}>
          <Button variant="plain" block class="hold-btn" disabled={hold.busy()} onClick={() => setHold('DELETE')}>
            Release Hold
          </Button>
        </Show>
        <Show when={hold.error()}>
          <p class="dk-error pdp-hint" role="alert">
            {hold.error()}
          </p>
        </Show>
        <p class="pdp-hint">
          {sold()
            ? 'This piece has sold. Message us and we’ll help you find another.'
            : state() === 'held' && p.l.hold && !mine()
              ? p.l.hold.holder
                ? `Held by ${p.l.hold.holder} until ${clockTime(p.l.hold.until)}.`
                : `Another buyer has this on hold until ${clockTime(p.l.hold.until)}. Message us to be next in line.`
              : state() === 'available' && holdsOffered()
                ? 'A hold keeps this piece off the market while you message us.'
                : `Opens WhatsApp with a message to ${store()?.name ?? 'us'} about this piece.`}
        </p>

        <div class="pdp-actions">
          <Show when={!staff()}>
            <Button
              variant="gray"
              icon={isSaved(p.l.id) ? Glyph.heartFill() : Glyph.heart()}
              onClick={save}
              class={isSaved(p.l.id) ? 'saved' : undefined}
            >
              {isSaved(p.l.id) ? 'Saved' : 'Save'}
            </Button>
          </Show>
          <Button variant="gray" icon={Glyph.share()} onClick={share}>
            <span aria-live="polite">{shared() ? 'Link Copied' : 'Share'}</span>
          </Button>
          <Show when={staff()}>
            <Button variant="gray" href={`/manage?edit=${p.l.id}`}>
              Edit
            </Button>
          </Show>
        </div>

        <section class="pdp-section">
          <h2>Details</h2>
          <Specs l={p.l} />
        </section>
        <Show when={p.l.notes}>
          <section class="pdp-section">
            <h2>Notes</h2>
            <p class="notes">{p.l.notes}</p>
          </section>
        </Show>
      </div>
    </div>
  );
}

export default function ListingPage() {
  const params = useParams<{id: string}>();
  const [listing, {mutate, refetch}] = createResource(
    () => params.id,
    id => api<Listing>(`/listings/${id}`),
  );
  const current = () => listing.latest ?? cached(params.id);
  useTitle(() => (current() ? listingTitle(current()!) : undefined));

  return (
    <Container>
      <nav class="crumb">
        <a href="/">
          {Glyph.back()}
          Catalog
        </a>
      </nav>
      <Show
        when={current()}
        fallback={
          <Show when={listing.error} fallback={<div class="pdp pdp-loading" aria-busy="true" />}>
            <EmptyState
              title={listing.error instanceof ApiError && listing.error.status === 404 ? 'No longer available' : 'Something went wrong'}
              action={<Button href="/">Browse the Catalog</Button>}
            >
              {listing.error instanceof ApiError && listing.error.status === 404
                ? 'This piece was removed. Plenty more to see.'
                : 'Try again in a moment.'}
            </EmptyState>
          </Show>
        }
      >
        {l => <Detail l={l()} onChange={mutate} onExpire={() => void refetch()} />}
      </Show>
    </Container>
  );
}
