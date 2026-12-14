import {useStore} from '../lib/session';
import {vars} from '@ex-operato/design-kit';

export function Mark(p: {name?: string; size?: number}) {
  const storeName = useStore()?.name;
  const letter = (p.name ?? storeName ?? '').trim().slice(0, 1).toUpperCase() || '◷';
  return (
    <span className="mark" style={vars({'--mark-size': `${p.size ?? 64}px`})} aria-hidden="true">
      {letter}
    </span>
  );
}
