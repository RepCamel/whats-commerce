import {api} from '../lib/api';
import {store} from '../lib/session';
import {forget} from '../lib/catalog';
import {clockTime, STATUS_LABEL} from '../lib/format';
import {PhotoStrip, type StripItem} from './PhotoStrip';
import {inventory, refreshListings} from './inventory-store';
import {createMemo, createSignal, For, Match, onCleanup, Show, Switch, untrack} from 'solid-js';
import {Accordion, Cell, createAction, ListSection, Segmented, Sheet} from '@ex-operato/design-kit';
import {
  hasFactory,
  KIND_LABEL,
  KIND_GROUPS,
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

const STATUS_OPTIONS = LISTING_STATUSES.map(value => ({value, label: STATUS_LABEL[value]}));
const KIND_OPTIONS = LISTING_KINDS.map(value => ({value, label: KIND_LABEL[value]}));

const PLACEHOLDER: Record<ListingKind, {brand: string; model: string}> = {
  watch: {brand: 'Rolex', model: 'Submariner Date'},
  jewelry: {brand: 'Cartier', model: 'Love Bracelet'},
  handbag: {brand: 'Hermès', model: 'Birkin 30'},
  other: {brand: 'Brand', model: 'Item name'},
};

const NOTES_HINT: Record<ListingKind, string> = {
  watch: 'Service history, wear, extras like spare links. Shown on the listing.',
  jewelry: 'Wear, resizing, certificates. Shown on the listing.',
  handbag: 'Wear on corners and handles, interior, smell. Shown on the listing.',
  other: 'Shown on the listing.',
};

const currencySymbol = (currency: string) =>
  new Intl.NumberFormat(undefined, {style: 'currency', currency}).formatToParts(0).find(p => p.type === 'currency')?.value ?? currency;

function distinct(key: 'brand' | 'factory' | 'version') {
  return createMemo(() => [...new Set((inventory.latest ?? []).map(l => l[key]).filter(Boolean))].sort());
}

function specHistory() {
  return createMemo(() => {
    const seen = new Map<string, Set<string>>();
    for (const l of inventory.latest ?? []) {
      for (const f of kindFields(l.kind)) {
        const v = l.specs[f.key];
        if (f.input !== 'text' || !v) continue;
        seen.set(f.key, (seen.get(f.key) ?? new Set()).add(v));
      }
    }
    return seen;
  });
}

function SpecSection(p: {group: SpecGroup; specs: Specs; onChange: (key: string) => (v: string) => void}) {
  const filled = () => p.group.fields.filter(f => p.specs[f.key]).length;
  const open = untrack(() => !!p.group.open || filled() > 0);
  return (
    <Accordion label={p.group.label} value={filled() ? `${filled()} of ${p.group.fields.length}` : undefined} open={open}>
      <For each={p.group.fields}>{f => <SpecCell field={f} value={p.specs[f.key] ?? ''} onChange={p.onChange(f.key)} />}</For>
    </Accordion>
  );
}

function SpecCell(p: {field: SpecField; value: string; onChange: (v: string) => void}) {
  const f = p.field;
  return (
    <Cell label={f.label}>
      <Switch>
        <Match when={f.input === 'select'}>
          <select class="spec-select" classList={{empty: !p.value}} value={p.value} onChange={e => p.onChange(e.currentTarget.value)}>
            <option value="">Choose</option>
            <For each={f.options}>{o => <option value={o}>{o}</option>}</For>
          </select>
        </Match>
        <Match when={f.input === 'number'}>
          <span class="price-input">
            <input
              inputmode="decimal"
              placeholder={f.placeholder ?? 'Optional'}
              value={p.value}
              onInput={e => p.onChange(e.currentTarget.value)}
              maxLength={9}
            />
            <Show when={f.unit}>
              <span class="price-symbol">{f.unit}</span>
            </Show>
          </span>
        </Match>
        <Match when={f.input === 'text'}>
          <input
            list={`wc-spec-${f.key}`}
            placeholder={f.placeholder ?? 'Optional'}
            value={p.value}
            onInput={e => p.onChange(e.currentTarget.value)}
            maxLength={120}
          />
        </Match>
      </Switch>
    </Cell>
  );
}

export function ListingEditor(p: {listing?: Listing; onClose: () => void}) {
  const l = p.listing;
  const [form, setForm] = createSignal({
    brand: l?.brand ?? '',
    model: l?.model ?? '',
    factory: l?.factory ?? '',
    version: l?.version ?? '',
    price: l ? String(l.price) : '',
    notes: l?.notes ?? '',
  });
  const [status, setStatus] = createSignal<ListingStatus>(l?.status ?? 'available');
  const [kind, setKind] = createSignal<ListingKind>(l?.kind ?? 'watch');
  const [specs, setSpecs] = createSignal<Specs>({...l?.specs});
  const setSpec = (key: string) => (v: string) => setSpecs({...specs(), [key]: v});
  const [items, setItems] = createSignal<StripItem[]>((l?.photos ?? []).map(ph => ({key: ph.id, id: ph.id, url: photoUrl(ph.id)})));
  const [progress, setProgress] = createSignal('');
  const [createdId, setCreatedId] = createSignal<string | undefined>();
  const [hold, setHold] = createSignal(l?.hold ?? null);
  let changed = false;
  const {busy, error, setError, run} = createAction();
  const brands = distinct('brand');
  const factories = distinct('factory');
  const versions = distinct('version');
  const history = specHistory();

  onCleanup(() => items().forEach(it => it.image && URL.revokeObjectURL(it.url)));

  const set = (k: keyof ReturnType<typeof form>) => (e: {currentTarget: {value: string}}) => setForm({...form(), [k]: e.currentTarget.value});

  const save = () =>
    run(async () => {
      const f = form();
      const price = Number(f.price.replace(/[^\d.]/g, ''));
      const parsed = ListingInput.safeParse({
        ...f,
        kind: kind(),
        specs: specs(),
        price: f.price.trim() === '' || Number.isNaN(price) ? undefined : price,
        status: status(),
      });
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      setProgress('Saving…');
      try {
        const id = l?.id ?? createdId();
        const saved = id
          ? await api<Listing>(`/listings/${id}`, {method: 'PUT', body: parsed.data})
          : await api<Listing>('/listings', {body: parsed.data});
        setCreatedId(saved.id);
        const keep = new Set(
          items()
            .map(it => it.id)
            .filter(Boolean),
        );
        for (const ph of l?.photos ?? []) if (!keep.has(ph.id)) await api(`/listings/${saved.id}/photos/${ph.id}`, {method: 'DELETE'});
        const pending = items().filter(it => it.image);
        const ids: string[] = [];
        let n = 0;
        for (const it of items()) {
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

  const close = () => {
    if (changed) refreshListings();
    p.onClose();
  };

  const release = () =>
    void run(async () => {
      await api(`/listings/${l!.id}/hold`, {method: 'DELETE'});
      changed = true;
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
    <Sheet
      open
      width={620}
      title={l ? 'Edit Listing' : 'New Listing'}
      onClose={() => !busy() && close()}
      locked={busy()}
      done={
        <button type="button" disabled={busy()} onClick={() => void save()}>
          {l ? 'Save' : 'Add'}
        </button>
      }
    >
      <form
        onSubmit={e => {
          e.preventDefault();
          void save();
        }}
      >
        <PhotoStrip items={items()} onChange={setItems} onError={setError} busy={busy()} />

        <ListSection title="Type">
          <Cell>
            <Segmented label="Type" value={kind()} options={KIND_OPTIONS} onChange={setKind} class="status-seg" />
          </Cell>
        </ListSection>

        <ListSection title="Details">
          <Cell label="Brand">
            <input
              list="wc-brands"
              placeholder={PLACEHOLDER[kind()].brand}
              value={form().brand}
              onInput={set('brand')}
              autofocus={!l}
              required
              maxLength={60}
            />
          </Cell>
          <Cell label="Model">
            <input placeholder={PLACEHOLDER[kind()].model} value={form().model} onInput={set('model')} required maxLength={120} />
          </Cell>
          <Show when={hasFactory(kind())}>
            <Cell label="Factory">
              <input list="wc-factories" placeholder="Optional" value={form().factory} onInput={set('factory')} maxLength={60} />
            </Cell>
            <Cell label="Version">
              <input list="wc-versions" placeholder="Optional" value={form().version} onInput={set('version')} maxLength={60} />
            </Cell>
          </Show>
          <Cell label="Price">
            <span class="price-input">
              <span class="price-symbol">{currencySymbol(store()?.currency ?? 'USD')}</span>
              <input inputmode="decimal" placeholder="0" value={form().price} onInput={set('price')} required />
            </span>
          </Cell>
        </ListSection>

        <ListSection title={`${KIND_LABEL[kind()]} Specs`} foot="All optional. Fill in what you know now and come back for the rest.">
          <For each={KIND_GROUPS[kind()]}>{g => <SpecSection group={g} specs={specs()} onChange={setSpec} />}</For>
        </ListSection>

        <Show when={hold()}>
          {h => (
            <ListSection title="Hold" foot="Marking it Reserved, Sold or Hidden also ends the hold.">
              <Cell title={`Held by ${h().holder ?? 'a buyer'}`} detail={`Until ${clockTime(h().until)}`} />
              <Cell action onClick={release} disabled={busy()}>
                Release Hold
              </Cell>
            </ListSection>
          )}
        </Show>

        <ListSection title="Status" foot={status() === 'hidden' ? 'Hidden listings are only visible to admins.' : undefined}>
          <Cell>
            <Segmented label="Status" value={status()} options={STATUS_OPTIONS} onChange={setStatus} class="status-seg" />
          </Cell>
        </ListSection>

        <ListSection title="Notes" foot={NOTES_HINT[kind()]}>
          <Cell>
            <textarea rows="4" placeholder="Optional" value={form().notes} onInput={set('notes')} maxLength={4000} />
          </Cell>
        </ListSection>

        <Show when={error() || progress()}>
          <p class={error() ? 'dk-error editor-msg' : 'editor-msg'} role={error() ? 'alert' : 'status'}>
            {error() || progress()}
          </p>
        </Show>

        <Show when={l}>
          <ListSection>
            <Cell href={`/w/${l!.id}`} title="View in Store" chevron />
            <Cell danger onClick={remove} disabled={busy()}>
              Delete Listing
            </Cell>
          </ListSection>
        </Show>
        <button hidden />
      </form>
      <datalist id="wc-brands">
        <For each={brands()}>{b => <option value={b} />}</For>
      </datalist>
      <datalist id="wc-factories">
        <For each={factories()}>{b => <option value={b} />}</For>
      </datalist>
      <datalist id="wc-versions">
        <For each={versions()}>{b => <option value={b} />}</For>
      </datalist>
      <For each={[...history().entries()]}>
        {([key, values]) => (
          <datalist id={`wc-spec-${key}`}>
            <For each={[...values].sort()}>{v => <option value={v} />}</For>
          </datalist>
        )}
      </For>
    </Sheet>
  );
}
