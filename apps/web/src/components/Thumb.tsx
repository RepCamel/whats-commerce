import {Glyph} from '../lib/icons';
import {photoUrl} from '@wc/shared';

export function Thumb(p: {id?: string | null}) {
  if (!p.id) return <span className="thumb thumb-empty">{Glyph.watch()}</span>;
  return <img className="thumb" src={photoUrl(p.id)} alt="" loading="lazy" />;
}
