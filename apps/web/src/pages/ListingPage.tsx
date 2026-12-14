import {Glyph} from '../lib/icons';
import {useNow} from '../lib/clock';
import {useTitle} from '../lib/title';
import {purchaseUrl} from '../lib/format';
import {refetchHolds} from '../lib/holds';
import {Gallery} from '../components/Gallery';
import {useLocation, useParams} from 'wouter';
import {api, ApiError, useMe} from '../lib/api';
import {buyMessage, waLink} from '../lib/whatsapp';
import {toggleSaved, useIsSaved} from '../lib/saved';
import {cached, refetchCatalog} from '../lib/catalog';
import {useEffect, useRef, useState, type MouseEvent} from 'react';
import {useHoldsOffered, useStaff, useStore} from '../lib/session';
import {badgeLabel, KIND_LABEL, listingTitle, specRows, type Listing} from '@wc/shared';
import {Badge, Button, Container, copyText, EmptyState, useAction, useResource} from '@ex-operato/design-kit';
import {clockTime, holdLength, listingUrl, money, specLine, stateOf, STATUS_LABEL, STATUS_TONE, timeLeft} from '../lib/format';

function Specs({l}: {l: Listing}) {
  const rows = [
    ['Type', l.kind === 'watch' ? '' : KIND_LABEL[l.kind]],
    ['Brand', l.brand],
    ['Model', l.model],
    ...specRows(l).map(r => [r.label, r.value]),
    ['Factory', l.factory],
    ['Version', l.version],
    ['Price', money(l.price)],
    ['Status', STATUS_LABEL[stateOf(l)]],
  ].filter(([, v]) => v);
  return (
    <dl className="specs">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Detail({l, onChange, onExpire}: {l: Listing; onChange: (l: Listing) => void; onExpire: () => void}) {
  const [, navigate] = useLocation();
  const now = useNow();
  const hold = useAction();
  const me = useMe();
  const staff = useStaff();
  const store = useStore();
  const holdsOffered = useHoldsOffered();
  const isSaved = useIsSaved(l.id);
  const [shared, setShared] = useState(false);
  const sold = l.status === 'sold';
  const state = stateOf(l);
  const mine = !!l.hold?.mine;
  const login = () => navigate(`/login?next=${encodeURIComponent(`/w/${l.id}`)}`);

  const lapsed = useRef('');
  const until = l.hold?.until;
  const expired = !!until && Date.parse(until) <= now;
  useEffect(() => {
    if (until && expired && until !== lapsed.current) {
      lapsed.current = until;
      onExpire();
    }
  }, [until, expired]);

  const setHold = (method: 'POST' | 'DELETE') => {
    if (!me) return login();
    void hold.run(async () => {
      onChange(await api<Listing>(`/listings/${l.id}/hold`, {method}));
      void refetchHolds();
      void refetchCatalog();
    });
  };
  const url = listingUrl(l.id);
  const number = store?.whatsapp ?? '';
  const [fresh, setFresh] = useState(() => crypto.randomUUID());
  const tracked = !!me && !staff && !sold;
  const ref = l.purchase ?? fresh;
  const buy = sold
    ? waLink(number, `Hi! I saw the ${listingTitle(l)} has sold. Do you have anything similar?\n\n${url}`)
    : waLink(number, buyMessage(l, url, tracked ? purchaseUrl(ref) : undefined));
  const track = () => {
    if (!tracked) return;
    const id = ref;
    void api('/purchases', {body: {id, listingId: l.id}, keepalive: true}).catch(() => {});
    if (!l.purchase) {
      setTimeout(() => {
        onChange({...l, purchase: id});
        setFresh(crypto.randomUUID());
      });
    }
  };

  const share = async (e: MouseEvent<HTMLElement>) => {
    const data = {title: listingTitle(l), url};
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share(data).catch(() => {});
    if (await copyText(url, e.currentTarget)) {
      setShared(true);
      setTimeout(() => setShared(false), 1600);
    }
  };

  const save = () => {
    if (!me) return login();
    void toggleSaved(l).catch(() => {});
  };

  const spec = specLine(l);

  return (
    <div className="pdp">
      <Gallery photos={l.photos} alt={listingTitle(l)} />
      <div className="pdp-info">
        <span className="pdp-brand">{l.brand}</span>
        <h1>{l.model}</h1>
        {!!l.badges?.length && (
          <ul className="pdp-badges">
            {l.badges.map(b => (
              <li key={b}>{badgeLabel(l, b)}</li>
            ))}
          </ul>
        )}
        {spec && <p className="pdp-spec">{spec}</p>}
        <div className="pdp-price">
          <span>{money(l.price)}</span>
          {state !== 'available' && !mine && <Badge tone={STATUS_TONE[state]}>{STATUS_LABEL[state]}</Badge>}
        </div>

        {mine && l.hold && (
          <div className="hold-mine" role="status">
            <div className="hold-head">
              <b>Held for you</b>
              <span>{timeLeft(l.hold.until, now)}</span>
            </div>
            <p>Message us before {clockTime(l.hold.until)} to buy it. After that it goes back on sale.</p>
          </div>
        )}

        <Button href={buy} onClick={track} target="_blank" rel="noopener" block className={sold ? 'buy sold' : 'buy'} icon={Glyph.whatsapp()}>
          {sold ? 'Ask About Similar Pieces' : state === 'available' || mine ? 'Buy on WhatsApp' : 'Ask on WhatsApp'}
        </Button>
        {state === 'available' && holdsOffered && store && (
          <Button variant="gray" block className="hold-btn" disabled={hold.busy} onClick={() => setHold('POST')}>
            Hold for {holdLength(store.holdMinutes)}
          </Button>
        )}
        {mine && (
          <Button variant="plain" block className="hold-btn" disabled={hold.busy} onClick={() => setHold('DELETE')}>
            Release Hold
          </Button>
        )}
        {hold.error && (
          <p className="dk-error pdp-hint" role="alert">
            {hold.error}
          </p>
        )}
        <p className="pdp-hint">
          {sold
            ? 'This piece has sold. Message us and we’ll help you find another.'
            : state === 'held' && l.hold && !mine
              ? l.hold.holder
                ? `Held by ${l.hold.holder} until ${clockTime(l.hold.until)}.`
                : `Another buyer has this on hold until ${clockTime(l.hold.until)}. Message us to be next in line.`
              : state === 'available' && holdsOffered
                ? 'A hold keeps this piece off the market while you message us.'
                : `Opens WhatsApp with a message to ${store?.name ?? 'us'} about this piece.`}
        </p>

        <div className="pdp-actions">
          {!staff && (
            <Button variant="gray" icon={isSaved ? Glyph.heartFill() : Glyph.heart()} onClick={save} className={isSaved ? 'saved' : undefined}>
              {isSaved ? 'Saved' : 'Save'}
            </Button>
          )}
          <Button variant="gray" icon={Glyph.share()} onClick={share}>
            <span aria-live="polite">{shared ? 'Link Copied' : 'Share'}</span>
          </Button>
          {staff && (
            <Button variant="gray" href={`/manage/listings/${l.id}`}>
              Edit
            </Button>
          )}
        </div>

        <section className="pdp-section">
          <h2>Details</h2>
          <Specs l={l} />
        </section>
        {l.notes && (
          <section className="pdp-section">
            <h2>Notes</h2>
            <p className="notes">{l.notes}</p>
          </section>
        )}
      </div>
    </div>
  );
}

export default function ListingPage() {
  const {id} = useParams<{id: string}>();
  const listing = useResource(id, i => api<Listing>(`/listings/${i}`));
  const current = listing.data?.id === id ? listing.data : cached(id);
  useTitle(current ? listingTitle(current) : undefined);
  const notFound = listing.error instanceof ApiError && listing.error.status === 404;

  return (
    <Container>
      <nav className="crumb">
        <a href="/">
          {Glyph.back()}
          Catalog
        </a>
      </nav>
      {current ? (
        <Detail key={current.id} l={current} onChange={listing.mutate} onExpire={() => void listing.refetch()} />
      ) : listing.error ? (
        <EmptyState title={notFound ? 'No longer available' : 'Something went wrong'} action={<Button href="/">Browse the Catalog</Button>}>
          {notFound ? 'This piece was removed. Plenty more to see.' : 'Try again in a moment.'}
        </EmptyState>
      ) : (
        <div className="pdp pdp-loading" aria-busy="true" />
      )}
    </Container>
  );
}
