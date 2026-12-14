import {Photo} from './Photo';
import {cx} from '@ex-operato/design-kit';
import {badgeLabel, listingTitle, type Listing} from '@wc/shared';
import {money, specLine, stateOf, STATUS_LABEL} from '../lib/format';

export function ListingCard({listing: l, eager}: {listing: Listing; eager?: boolean}) {
  const state = stateOf(l);
  const spec = specLine(l);
  return (
    <a className={cx('card', l.status === 'sold' && 'sold')} href={`/w/${l.id}`}>
      <div className="card-media">
        <Photo id={l.photos[0]?.id} alt={listingTitle(l)} eager={eager} />
        <div className="card-flags">
          {state !== 'available' && state !== 'hidden' && (
            <span className={cx('card-flag', state !== 'sold' && 'reserved')}>{l.hold?.mine ? 'Held for You' : STATUS_LABEL[state]}</span>
          )}
          {(l.badges ?? []).map(b => (
            <span key={b} className="card-flag badge">
              {badgeLabel(l, b)}
            </span>
          ))}
        </div>
      </div>
      <div className="card-body">
        <span className="card-brand">{l.brand}</span>
        <span className="card-model">{l.model}</span>
        {spec && <span className="card-spec">{spec}</span>}
        <span className="card-price">{money(l.price)}</span>
      </div>
    </a>
  );
}

export function CardSkeletons(p: {count?: number}) {
  return (
    <>
      {Array.from({length: p.count ?? 8}, (_, i) => (
        <div key={i} className="card skeleton" aria-hidden="true">
          <div className="card-media" />
          <div className="card-body">
            <span className="sk-line short" />
            <span className="sk-line" />
            <span className="sk-line short" />
          </div>
        </div>
      ))}
    </>
  );
}
