import {Glyph} from '../lib/icons';
import {MAX_PHOTOS} from '@wc/shared';
import {Icon} from '@ex-operato/design-kit';
import {createSignal, For, Show} from 'solid-js';
import {prepareImage, type PreparedImage} from '../lib/image';

export type StripItem = {key: string; id?: string; url: string; image?: PreparedImage};

export function PhotoStrip(p: {items: StripItem[]; onChange: (items: StripItem[]) => void; onError: (msg: string) => void; busy?: boolean}) {
  const [drag, setDrag] = createSignal<number | null>(null);
  const [reading, setReading] = createSignal(0);

  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...p.items];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    p.onChange(next);
  };

  const add = async (files: FileList | null) => {
    const list = [...(files ?? [])].slice(0, MAX_PHOTOS - p.items.length);
    if (files && files.length > list.length) p.onError(`A listing can have up to ${MAX_PHOTOS} photos.`);
    setReading(list.length);
    const added: StripItem[] = [];
    for (const f of list) {
      try {
        const image = await prepareImage(f);
        added.push({key: crypto.randomUUID(), url: URL.createObjectURL(image.blob), image});
      } catch {
        p.onError(`Couldn’t read ${f.name}.`);
      }
      setReading(n => n - 1);
    }
    p.onChange([...p.items, ...added]);
  };

  return (
    <section class="dk-list-section">
      <div class="photo-strip" classList={{busy: p.busy}}>
        <For each={p.items}>
          {(it, i) => (
            <div
              class="ps-item"
              classList={{dragging: drag() === i()}}
              draggable={!p.busy}
              onDragStart={e => {
                setDrag(i());
                e.dataTransfer!.effectAllowed = 'move';
              }}
              onDragEnd={() => setDrag(null)}
              onDragOver={e => {
                e.preventDefault();
                const from = drag();
                if (from != null && from !== i()) {
                  move(from, i());
                  setDrag(i());
                }
              }}
              onDrop={e => e.preventDefault()}
            >
              <button
                type="button"
                class="ps-img"
                disabled={p.busy}
                aria-label={i() === 0 ? 'Cover photo' : 'Make cover photo'}
                title={i() === 0 ? 'Cover photo' : 'Make cover'}
                onClick={() => move(i(), 0)}
              >
                <img src={it.url} alt="" draggable={false} />
              </button>
              <Show when={i() === 0}>
                <span class="ps-cover">Cover</span>
              </Show>
              <Show when={!p.busy}>
                <button type="button" class="ps-remove" aria-label="Remove photo" onClick={() => p.onChange(p.items.filter(x => x !== it))}>
                  {Icon.close()}
                </button>
              </Show>
            </div>
          )}
        </For>
        <For each={Array.from({length: reading()})}>{() => <div class="ps-item ps-reading" aria-hidden="true" />}</For>
        <Show when={p.items.length < MAX_PHOTOS && !p.busy}>
          <label class="ps-add">
            <input type="file" accept="image/*" multiple hidden onChange={e => void add(e.currentTarget.files).then(() => (e.target.value = ''))} />
            {Glyph.photo()}
            <span>Add</span>
          </label>
        </Show>
      </div>
      <p class="dk-list-foot">
        {p.items.length ? 'Tap a photo to make it the cover. Drag to reorder.' : 'Add photos. Clear, well-lit shots sell faster.'}
      </p>
    </section>
  );
}
