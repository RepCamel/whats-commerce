import {Show} from 'solid-js';
import {Glyph} from '../lib/icons';
import {photoUrl} from '@wc/shared';

export function Thumb(p: {id?: string | null}) {
  return (
    <Show when={p.id} fallback={<span class="thumb thumb-empty">{Glyph.watch()}</span>}>
      {id => <img class="thumb" src={photoUrl(id())} alt="" loading="lazy" />}
    </Show>
  );
}
