import type {ChangeEvent} from 'react';
import {clockTime, money, specLine} from './format';
import {listingTitle, type Listing} from '@wc/shared';

export const waLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

// ITU calling codes: 1 and 7 are one digit, these are two, the rest are three.
const CC2 = new Set([
  20, 27, 30, 31, 32, 33, 34, 36, 39, 40, 41, 43, 44, 45, 46, 47, 48, 49, 51, 52, 53, 54, 55, 56, 57, 58, 60, 61, 62, 63, 64, 65, 66, 81, 82, 84, 86,
  90, 91, 92, 93, 94, 95, 98,
]);
const ccLength = (d: string) => (d[0] === '1' || d[0] === '7' ? 1 : CC2.has(Number(d.slice(0, 2))) ? 2 : 3);

/** Formats digits as an international number while typing: +1 (555) 123-4567, +44 7911 123 456. */
export function formatPhone(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 15);
  if (!d) return '';
  const n = ccLength(d);
  const cc = d.slice(0, n);
  const rest = d.slice(n);
  if (!rest) return `+${cc}`;
  if (cc === '1') {
    const [a, b, c] = [rest.slice(0, 3), rest.slice(3, 6), rest.slice(6, 10)];
    if (!b) return `+1 (${a}`;
    return `+1 (${a}) ${b}${c ? `-${c}` : ''}`;
  }
  // Groups of three, ending in one or two groups of four so no group is left short.
  const tail = rest.length <= 4 ? 1 : [0, 1, 2][rest.length % 3];
  const groups: string[] = [];
  let i = 0;
  while (rest.length - i > tail * 4) groups.push(rest.slice(i, (i += 3)));
  while (i < rest.length) groups.push(rest.slice(i, (i += 4)));
  return `+${cc} ${groups.join(' ')}`;
}

/** onInput handler that reformats a phone field in place and keeps the caret after the same digit. */
export const phoneInput = (get: () => string, set: (v: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
  const el = e.currentTarget;
  const digits = (v: string) => v.replace(/\D/g, '');
  let raw = el.value;
  let caret = el.selectionStart ?? raw.length;
  // Backspacing over a space or bracket would change nothing, so remove the digit before it instead.
  if ((e.nativeEvent as InputEvent).inputType === 'deleteContentBackward' && digits(raw) === digits(get())) {
    let j = caret;
    while (j > 0 && !/\d/.test(raw[j - 1])) j--;
    if (j > 0) {
      raw = raw.slice(0, j - 1) + raw.slice(j);
      caret = j - 1;
    }
  }
  const before = digits(raw.slice(0, caret)).length;
  const next = formatPhone(raw);
  set(next);
  el.value = next;
  let pos = 0;
  for (let seen = 0; pos < next.length && seen < before; pos++) if (/\d/.test(next[pos])) seen++;
  el.setSelectionRange(pos, pos);
};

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
