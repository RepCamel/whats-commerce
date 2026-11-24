import {store} from '../lib/session';

export function Mark(p: {name?: string; size?: number}) {
  const letter = () => (p.name ?? store()?.name ?? '').trim().slice(0, 1).toUpperCase() || '◷';
  return (
    <span class="mark" style={{'--mark-size': `${p.size ?? 64}px`}} aria-hidden="true">
      {letter()}
    </span>
  );
}
