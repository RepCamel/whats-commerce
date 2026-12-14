import {Glyph} from '../lib/icons';
import {photoUrl} from '@wc/shared';

export function Photo(p: {id?: string; alt: string; eager?: boolean; className?: string}) {
  if (!p.id)
    return (
      <span className={`photo-empty ${p.className ?? ''}`} role="img" aria-label={p.alt}>
        {Glyph.watch()}
      </span>
    );
  return (
    <img
      className={`photo ${p.className ?? ''}`}
      src={photoUrl(p.id)}
      alt={p.alt}
      loading={p.eager ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={e => e.currentTarget.classList.add('loaded')}
      ref={el => {
        if (el?.complete) el.classList.add('loaded');
      }}
    />
  );
}
