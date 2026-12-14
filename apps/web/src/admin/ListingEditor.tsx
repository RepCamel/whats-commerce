import {learn} from './learn';
import {api} from '../lib/api';
import {Glyph} from '../lib/icons';
import {forget} from '../lib/catalog';
import {useStore} from '../lib/session';
import {BadgePicker} from './BadgePicker';
import {RepSearch, type RepFill} from './RepFinder';
import {clockTime, STATUS_LABEL} from '../lib/format';
import {PhotoStrip, type StripItem} from './PhotoStrip';
import {inventory, refreshListings} from './inventory-store';
import {useEffect, useMemo, useRef, useState, type ChangeEvent} from 'react';
import {Accordion, Button, Cell, cx, ListSection, Segmented, useAction} from '@ex-operato/design-kit';
import {
  hasFactory,
  KIND_GROUPS,
  KIND_LABEL,
  kindFields,
  LISTING_KINDS,
  LISTING_STATUSES,
  ListingInput,
  photoUrl,
  type Listing,
  type ListingKind,
  type ListingStatus,
  type Photo,
  type SpecField,
  type SpecGroup,
  type Specs,
} from '@wc/shared';

const KIND_OPTIONS = LISTING_KINDS.map(value => ({value, label: KIND_LABEL[value]}));

const PLACEHOLDER: Record<ListingKind, {brand: string; model: string}> = {
  watch: {brand: 'Rolex', model: 'Submariner Date'},
  jewelry: {brand: 'Cartier', model: 'Love Bracelet'},
  handbag: {brand: 'Hermès', model: 'Birkin 30'},
  other: {brand: 'Brand', model: 'Item name'},
};

const STATUS_OPTIONS = LISTING_STATUSES.map(value => ({value, label: STATUS_LABEL[value]}));

const NOTES_HINT: Record<ListingKind, string> = {
  watch: 'Service history, wear, extras like spare links. Shown on the listing.',
  jewelry: 'Wear, resizing, certificates. Shown on the listing.',
  handbag: 'Wear on corners and handles, interior, smell. Shown on the listing.',
  other: 'Shown on the listing.',
};

const currencySymbol = (currency: string) =>
  new Intl.NumberFormat(undefined, {style: 'currency', currency}).formatToParts(0).find(p => p.type === 'currency')?.value ?? currency;

function useDistinct(listings: Listing[] | undefined, key: 'brand' | 'factory' | 'version') {
  return useMemo(() => [...new Set((listings ?? []).map(l => l[key]).filter(Boolean))].sort(), [listings, key]);
}

function useSpecHistory(listings: Listing[] | undefined) {
  return useMemo(() => {
    const seen = new Map<string, Set<string>>();
    for (const l of listings ?? []) {
      for (const f of kindFields(l.kind)) {
        const v = l.specs[f.key];
        if (f.input !== 'text' || !v) continue;
        seen.set(f.key, (seen.get(f.key) ?? new Set()).add(v));
      }
    }
    return seen;
  }, [listings]);
}

function SpecSection(p: {group: SpecGroup; specs: Specs; onChange: (key: string) => (v: string) => void}) {
  const filled = p.group.fields.filter(f => p.specs[f.key]).length;
  const [open] = useState(filled > 0);
  return (
    <Accordion label={p.group.label} value={filled ? `${filled} of ${p.group.fields.length}` : undefined} open={open}>
      {p.group.fields.map(f => (
        <SpecCell key={f.key} field={f} value={p.specs[f.key] ?? ''} onChange={p.onChange(f.key)} />
      ))}
    </Accordion>
  );
}

function SpecCell(p: {field: SpecField; value: string; onChange: (v: string) => void}) {
  const f = p.field;
  return (
    <Cell label={f.label}>
      {f.input === 'select' && (
        <select className={cx('spec-select', !p.value && 'empty')} value={p.value} onChange={e => p.onChange(e.currentTarget.value)}>
          <option value="">Choose</option>
          {f.options?.map(o => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )}
      {f.input === 'number' && (
        <span className="price-input">
          <input
            inputMode="decimal"
            placeholder={f.placeholder ?? 'Optional'}
            value={p.value}
            onChange={e => p.onChange(e.currentTarget.value)}
            maxLength={9}
          />
          {f.unit && <span className="price-symbol">{f.unit}</span>}
        </span>
      )}
      {f.input === 'text' && (
        <input
          list={`wc-spec-${f.key}`}
          placeholder={f.placeholder ?? 'Optional'}
          value={p.value}
          onChange={e => p.onChange(e.currentTarget.value)}
          maxLength={120}
        />
      )}
    </Cell>
  );
}

type Form = {brand: string; model: string; factory: string; version: string; price: string; notes: string};

export function ListingEditor(p: {listing?: Listing; onClose: () => void}) {
  const l = p.listing;
  const store = useStore();
  const listings = inventory(s => s.data);
  const [form, setForm] = useState<Form>({
    brand: l?.brand ?? '',
    model: l?.model ?? '',
    factory: l?.factory ?? '',
    version: l?.version ?? '',
    price: l ? String(l.price) : '',
    notes: l?.notes ?? '',
  });
  const [status, setStatus] = useState<ListingStatus>(l?.status ?? 'available');
  const [kind, setKind] = useState<ListingKind | undefined>(l?.kind);
  const [specs, setSpecs] = useState<Specs>({...l?.specs});
  const [badges, setBadges] = useState<string[]>(l?.badges ?? []);
  const setSpec = (key: string) => (v: string) => setSpecs(s => ({...s, [key]: v}));
  const [items, setItems] = useState<StripItem[]>(() => (l?.photos ?? []).map(ph => ({key: ph.id, id: ph.id, url: photoUrl(ph.id)})));
  const [progress, setProgress] = useState('');
  const [createdId, setCreatedId] = useState<string | undefined>();
  const [hold, setHold] = useState(l?.hold ?? null);
  const changed = useRef(false);
  const {busy, error, setError, run} = useAction();
  const brands = useDistinct(listings, 'brand');
  const factories = useDistinct(listings, 'factory');
  const versions = useDistinct(listings, 'version');
  const history = useSpecHistory(listings);

  const latestItems = useRef(items);
  latestItems.current = items;
  useEffect(
    () => () => {
      latestItems.current.forEach(it => it.image && URL.revokeObjectURL(it.url));
      if (changed.current) refreshListings();
    },
    [],
  );

  const prefill = (reference?: string, base: {form: Form; specs: Specs} = {form, specs}) => {
    const k = kind;
    const f = base.form;
    if (!k || !f.brand.trim() || !f.model.trim()) return;
    const known = learn(k, f, reference);
    const next = {...base.specs};
    for (const [key, v] of Object.entries(known.specs)) next[key] ||= v;
    setSpecs(next);
    setForm({
      ...f,
      version: f.version || known.version || '',
      price: f.price || (known.price ? String(known.price) : ''),
    });
  };

  const fillFromRep = (fill: RepFill) => {
    const nextForm = {...form, brand: fill.brand, model: fill.model, factory: fill.factory};
    const nextSpecs = {...specs, ...fill.specs};
    setForm(nextForm);
    setSpecs(nextSpecs);
    prefill(fill.specs.reference, {form: nextForm, specs: nextSpecs});
  };

  const set = (k: keyof Form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const v = e.currentTarget.value;
    setForm(f => ({...f, [k]: v}));
  };

  const save = () =>
    run(async () => {
      const f = form;
      if (!kind) throw new Error('Pick a type first.');
      const price = Number(f.price.replace(/[^\d.]/g, ''));
      const parsed = ListingInput.safeParse({
        ...f,
        kind,
        specs,
        badges,
        price: f.price.trim() === '' || Number.isNaN(price) ? undefined : price,
        status,
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      setProgress('Saving…');
      try {
        const id = l?.id ?? createdId;
        const saved = id
          ? await api<Listing>(`/listings/${id}`, {method: 'PUT', body: parsed.data})
          : await api<Listing>('/listings', {body: parsed.data});
        setCreatedId(saved.id);
        const current = latestItems.current;
        const keep = new Set(current.map(it => it.id).filter(Boolean));
        for (const ph of l?.photos ?? []) if (!keep.has(ph.id)) await api(`/listings/${saved.id}/photos/${ph.id}`, {method: 'DELETE'});
        const pending = current.filter(it => it.image);
        const ids: string[] = [];
        let n = 0;
        for (const it of current) {
          if (it.id) {
            ids.push(it.id);
            continue;
          }
          setProgress(`Uploading ${++n} of ${pending.length}…`);
          const img = it.image!;
          const ph = await api<Photo>(`/listings/${saved.id}/photos?w=${img.width}&h=${img.height}`, {raw: img.blob});
          URL.revokeObjectURL(it.url);
          setItems(list => list.map(x => (x === it ? {key: x.key, id: ph.id, url: photoUrl(ph.id)} : x)));
          ids.push(ph.id);
        }
        const original = (l?.photos ?? []).map(ph => ph.id).join();
        if (ids.length > 1 && ids.join() !== original) await api(`/listings/${saved.id}/photos`, {method: 'PUT', body: {ids}});
        refreshListings();
        p.onClose();
      } finally {
        setProgress('');
      }
    });

  const release = () =>
    void run(async () => {
      await api(`/listings/${l!.id}/hold`, {method: 'DELETE'});
      changed.current = true;
      setHold(null);
    });

  const remove = () => {
    if (!l || !confirm(`Delete ${l.brand} ${l.model}? This can’t be undone.`)) return;
    void run(async () => {
      await api(`/listings/${l.id}`, {method: 'DELETE'});
      forget(l.id);
      refreshListings();
      p.onClose();
    });
  };

  return (
    <div className="review editor-page">
      <nav className="crumb">
        <a href="/manage">
          {Glyph.back()}
          Inventory
        </a>
      </nav>
      <header className="editor-head">
        <h1>{l ? 'Edit Listing' : 'New Listing'}</h1>
        <Button disabled={busy || !kind} onClick={() => void save()}>
          {l ? 'Save' : 'Add Listing'}
        </Button>
      </header>
      <form
        onSubmit={e => {
          e.preventDefault();
          void save();
        }}
      >
        <ListSection title="Type">
          <Cell>
            <Segmented<string> label="Type" value={kind ?? ''} options={KIND_OPTIONS} onChange={v => setKind(v as ListingKind)} />
          </Cell>
        </ListSection>

        {kind && (
          <>
            <ListSection title="Item" foot={kind === 'watch' ? 'Search a rep to fill this in, or type it yourself.' : undefined}>
              {kind === 'watch' && !l && (
                <div className="rep-inline">
                  <RepSearch onPick={fillFromRep} />
                </div>
              )}
              <Cell label="Brand">
                <input
                  list="wc-brands"
                  placeholder={PLACEHOLDER[kind].brand}
                  value={form.brand}
                  onChange={set('brand')}
                  onBlur={() => prefill()}
                  maxLength={80}
                  required
                />
              </Cell>
              <Cell label="Model">
                <input
                  placeholder={PLACEHOLDER[kind].model}
                  value={form.model}
                  onChange={set('model')}
                  onBlur={() => prefill()}
                  maxLength={120}
                  required
                />
              </Cell>
              {hasFactory(kind) && (
                <>
                  <Cell label="Factory">
                    <input list="wc-factories" placeholder="Optional" value={form.factory} onChange={set('factory')} maxLength={60} />
                  </Cell>
                  <Cell label="Version">
                    <input list="wc-versions" placeholder="Optional" value={form.version} onChange={set('version')} maxLength={60} />
                  </Cell>
                </>
              )}
              <Cell label="Price">
                <span className="price-input">
                  <span className="price-symbol">{currencySymbol(store?.currency ?? 'USD')}</span>
                  <input inputMode="decimal" placeholder="0" value={form.price} onChange={set('price')} maxLength={12} required />
                </span>
              </Cell>
            </ListSection>

            <ListSection title="Details" foot="All optional.">
              {KIND_GROUPS[kind][0].fields.map(f => (
                <SpecCell key={f.key} field={f} value={specs[f.key] ?? ''} onChange={setSpec(f.key)} />
              ))}
              {KIND_GROUPS[kind].slice(1).map(g => (
                <SpecSection key={`${kind}-${g.label}`} group={g} specs={specs} onChange={setSpec} />
              ))}
            </ListSection>

            <ListSection title="Badges" foot="Shown next to the listing in your store.">
              <BadgePicker badges={badges} specs={specs} onChange={setBadges} />
            </ListSection>

            {hold && (
              <ListSection title="Hold" foot="Marking it Reserved, Sold or Hidden also ends the hold.">
                <Cell title={`Held by ${hold.holder ?? 'a buyer'}`} detail={`Until ${clockTime(hold.until)}`} />
                <Cell action onClick={release} disabled={busy}>
                  Release Hold
                </Cell>
              </ListSection>
            )}

            <ListSection title="Status" foot={status === 'hidden' ? 'Hidden listings are only visible to admins.' : undefined}>
              <Cell>
                <Segmented label="Status" value={status} options={STATUS_OPTIONS} onChange={setStatus} className="status-seg" />
              </Cell>
            </ListSection>

            <ListSection title="Notes" foot={NOTES_HINT[kind]}>
              <Cell>
                <textarea rows={4} placeholder="Optional" value={form.notes} onChange={set('notes')} maxLength={4000} />
              </Cell>
            </ListSection>
            <PhotoStrip items={items} onChange={setItems} onError={setError} busy={busy} />
          </>
        )}

        {(error || progress) && (
          <p className={error ? 'dk-error editor-msg' : 'editor-msg'} role={error ? 'alert' : 'status'}>
            {error || progress}
          </p>
        )}

        {l && (
          <ListSection>
            <Cell href={`/w/${l.id}`} title="View in Store" chevron />
            <Cell danger onClick={remove} disabled={busy}>
              Delete Listing
            </Cell>
          </ListSection>
        )}
        {kind && (
          <div className="editor-actions">
            <Button size="lg" block disabled={busy} onClick={() => void save()}>
              {l ? 'Save Changes' : 'Add Listing'}
            </Button>
          </div>
        )}
        <button hidden />
      </form>
      <datalist id="wc-brands">
        {brands.map(b => (
          <option key={b} value={b} />
        ))}
      </datalist>
      <datalist id="wc-factories">
        {factories.map(b => (
          <option key={b} value={b} />
        ))}
      </datalist>
      <datalist id="wc-versions">
        {versions.map(b => (
          <option key={b} value={b} />
        ))}
      </datalist>
      {[...history.entries()].map(([key, values]) => (
        <datalist key={key} id={`wc-spec-${key}`}>
          {[...values].sort().map(v => (
            <option key={v} value={v} />
          ))}
        </datalist>
      ))}
    </div>
  );
}
