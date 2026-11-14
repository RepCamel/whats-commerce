import {Show} from 'solid-js';
import {Glyph} from '../lib/icons';
import {photoUrl} from '@wc/shared';

export function Photo(p: {id?: string; alt: string; eager?: boolean; class?: string}) {
  return (
    <Show
      when={p.id}
      fallback={
        <span class={`photo-empty ${p.class ?? ''}`} role="img" aria-label={p.alt}>
          {Glyph.watch()}
        </span>
      }
    >
      {id => (
        <img
          class={`photo ${p.class ?? ''}`}
          src={photoUrl(id())}
          alt={p.alt}
          loading={p.eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={e => e.currentTarget.classList.add('loaded')}
          ref={el => queueMicrotask(() => el.complete && el.classList.add('loaded'))}
        />
      )}
    </Show>
  );
}
