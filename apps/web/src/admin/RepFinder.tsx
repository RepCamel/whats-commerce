import {api} from '../lib/api';
import type {Rep} from '@wc/shared';
import {useMemo, useState} from 'react';
import {Cell, SearchField, useResource} from '@ex-operato/design-kit';

const LIMIT = 40;
const TIER_LABEL: Record<Rep['tier'], string> = {nwbig: 'NWBIG', super: 'Super', standard: 'Standard'};

let loaded: Promise<Rep[]> | undefined;
const loadReps = () => (loaded ??= api<Rep[]>('/reps').catch(err => ((loaded = undefined), Promise.reject(err))));

const repText = (r: Rep) => `${r.brand} ${r.model} ${r.reference} ${r.factory}`;
const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ');

export type RepFill = {brand: string; model: string; factory: string; specs: Record<string, string>};

function repFill(r: Rep): RepFill {
  const specs: Record<string, string> = {movement: r.movement};
  const reference = r.reference.replace(/\s*\(.*?\)\s*/g, ' ').trim();
  if (reference) specs.reference = reference;
  return {brand: r.brand, model: r.model, factory: r.factory, specs};
}

export function RepSearch(p: {onPick: (fill: RepFill) => void}) {
  const reps = useResource(loadReps);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Rep>();

  const index = useMemo(
    () => (reps.error ? [] : (reps.data ?? [])).map(r => ({r, hay: fold(`${r.brand} ${r.model} ${r.reference} ${r.factory} ${r.movement}`)})),
    [reps.data, reps.error],
  );
  const searching = !!query.trim() && query !== (picked ? repText(picked) : '');
  const results = useMemo(() => {
    const words = fold(query).split(' ').filter(Boolean);
    if (!words.length) return [];
    return index
      .filter(({hay}) => words.every(w => hay.includes(w)))
      .slice(0, LIMIT)
      .map(({r}) => r);
  }, [index, query]);

  const pick = (r: Rep) => {
    setPicked(r);
    setQuery(repText(r));
    p.onPick(repFill(r));
  };

  if (reps.error) return <p className="rep-hint">Rep search isn’t available right now. Fill in Brand and Model under Details.</p>;
  return (
    <>
      <div
        className="rep-search"
        onFocus={e => picked && e.target instanceof HTMLInputElement && e.target.select()}
        onKeyDown={e => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const first = searching && results[0];
          if (first) pick(first);
        }}
      >
        <SearchField value={query} onInput={setQuery} placeholder={reps.loading ? 'Loading Reps…' : 'Search Watches'} label="Search reps" />
      </div>
      {!searching ? (
        <p className="rep-hint">
          {picked ? 'Brand, model, factory, reference and movement filled in.' : 'Model, reference or factory, e.g. “Sub VSF” or “126610”.'}
        </p>
      ) : results.length ? (
        <div className="rep-results" role="listbox" aria-label="Reps">
          {results.map(r => (
            <Cell
              key={r.id}
              role="option"
              aria-selected={picked?.id === r.id}
              title={`${r.brand} ${r.model}`}
              detail={`${r.reference} · ${r.movement} · ${r.rank === 1 ? 'Top Pick' : TIER_LABEL[r.tier]}`}
              value={r.factory}
              checked={picked?.id === r.id}
              onClick={() => pick(r)}
            />
          ))}
        </div>
      ) : (
        <p className="rep-hint">{reps.loading ? 'Loading…' : 'No Results'}</p>
      )}
    </>
  );
}
