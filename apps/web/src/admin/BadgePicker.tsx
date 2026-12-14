import {useMemo, useState} from 'react';
import {Chip} from '@ex-operato/design-kit';
import {inventory} from './inventory-store';
import {BADGE_SUGGESTIONS, badgeLabel, MAX_BADGES, type Specs} from '@wc/shared';

const has = (list: readonly string[], b: string) => list.some(x => x.toLowerCase() === b.toLowerCase());

export function BadgePicker(p: {badges: string[]; specs: Specs; onChange: (badges: string[]) => void}) {
  const [draft, setDraft] = useState('');
  const listings = inventory(s => s.data);
  const choices = useMemo(() => {
    const used = (listings ?? []).flatMap(l => l.badges ?? []);
    const out: string[] = [];
    for (const b of [...p.badges, ...BADGE_SUGGESTIONS, ...used]) if (!has(out, b)) out.push(b);
    return out;
  }, [listings, p.badges]);
  const full = p.badges.length >= MAX_BADGES;

  const toggle = (b: string) =>
    p.onChange(has(p.badges, b) ? p.badges.filter(x => x.toLowerCase() !== b.toLowerCase()) : full ? p.badges : [...p.badges, b]);

  const add = () => {
    const b = draft.trim();
    if (!b) return;
    setDraft('');
    if (!has(p.badges, b) && !full) p.onChange([...p.badges, b]);
  };

  return (
    <div className="wz-choices">
      {choices.map(b => (
        <Chip key={b} pressed={has(p.badges, b)} onClick={() => toggle(b)}>
          {badgeLabel({specs: p.specs}, b)}
        </Chip>
      ))}
      <span className="wz-other">
        <input
          placeholder="New Badge"
          value={draft}
          maxLength={30}
          disabled={full}
          onChange={e => setDraft(e.currentTarget.value)}
          onKeyDown={e => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            add();
          }}
          onBlur={add}
        />
      </span>
    </div>
  );
}
