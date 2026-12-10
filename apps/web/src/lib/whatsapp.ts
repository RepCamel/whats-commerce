import {clockTime, money, specLine} from './format';
import {listingTitle, type Listing} from '@wc/shared';

export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

export function buyMessage(l: Listing, url: string, ref?: string) {
  const spec = specLine(l);
  const held = l.hold?.mine ? ['', `I have it on hold until ${clockTime(l.hold.until)}.`] : [];
  return [
    "Hi! I'd like to buy this:",
    '',
    `*${listingTitle(l)}*`,
    ...(spec ? [spec] : []),
    money(l.price),
    ...held,
    '',
    url,
    ...(ref ? [`Ref: ${ref}`] : []),
  ].join('\n');
}
