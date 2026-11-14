import {Show} from 'solid-js';
import {Photo} from './Photo';
import {listingTitle, type Listing} from '@wc/shared';
import {money, specLine, STATUS_LABEL} from '../lib/format';

export function ListingCard(p: {listing: Listing; eager?: boolean}) {
  const l = () => p.listing;
  return (
    <a class="card" href={`/w/${l().id}`} classList={{sold: l().status === 'sold'}}>
      <div class="card-media">
        <Photo id={l().photos[0]?.id} alt={listingTitle(l())} eager={p.eager} />
        <Show when={l().status === 'sold' || l().status === 'reserved'}>
          <span class="card-flag" classList={{reserved: l().status === 'reserved'}}>
            {STATUS_LABEL[l().status]}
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
