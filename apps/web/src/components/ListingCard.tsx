import {Show} from 'solid-js';
import {Photo} from './Photo';
import {listingTitle, type Listing} from '@wc/shared';
import {money, specLine, stateOf, STATUS_LABEL} from '../lib/format';

export function ListingCard(p: {listing: Listing; eager?: boolean}) {
  const l = () => p.listing;
  const state = () => stateOf(l());
  return (
    <a class="card" href={`/w/${l().id}`} classList={{sold: l().status === 'sold'}}>
      <div class="card-media">
        <Photo id={l().photos[0]?.id} alt={listingTitle(l())} eager={p.eager} />
        <Show when={state() !== 'available' && state() !== 'hidden'}>
          <span class="card-flag" classList={{reserved: state() !== 'sold'}}>
            {l().hold?.mine ? 'Held for You' : STATUS_LABEL[state()]}
          </span>
        </Show>
      </div>
      <div class="card-body">
        <span class="card-brand">{l().brand}</span>
        <span class="card-model">{l().model}</span>
        <Show when={specLine(l())}>
          <span class="card-spec">{specLine(l())}</span>
        </Show>
        <span class="card-price">{money(l().price)}</span>
      </div>
    </a>
  );
}

export function CardSkeletons(p: {count?: number}) {
  return (
    <>
      {Array.from({length: p.count ?? 8}, () => (
        <div class="card skeleton" aria-hidden="true">
          <div class="card-media" />
          <div class="card-body">
            <span class="sk-line short" />
            <span class="sk-line" />
            <span class="sk-line short" />
          </div>
        </div>
      ))}
    </>
  );
}
