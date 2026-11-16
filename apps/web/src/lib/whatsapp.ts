import {money, specLine} from './format';
import {listingTitle, type Listing} from '@wc/shared';

export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export function buyMessage(l: Listing, url: string) {
  const spec = specLine(l);
  return ["Hi! I'd like to buy this:", '', `*${listingTitle(l)}*`, ...(spec ? [spec] : []), money(l.price), '', url].join('\n');
}
