import {Glyph} from '../lib/icons';
import {MAX_PHOTOS} from '@wc/shared';
import {useRef, useState} from 'react';
import {cx, Icon} from '@ex-operato/design-kit';
import {prepareImage, type PreparedImage} from '../lib/image';

export type StripItem = {key: string; id?: string; url: string; image?: PreparedImage};

export function PhotoStrip(p: {items: StripItem[]; onChange: (items: StripItem[]) => void; onError: (msg: string) => void; busy?: boolean}) {
  const [drag, setDrag] = useState<number | null>(null);
  const [reading, setReading] = useState(0);
  const latest = useRef(p.items);
  latest.current = p.items;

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
    p.onChange([...latest.current, ...added]);
  };

  return (
    <section className="dk-list-section">
      <div className="dk-list-title">Photos</div>
      <div className={cx('photo-strip', p.busy && 'busy')}>
        {p.items.map((it, i) => (
          <div
            key={it.key}
            className={cx('ps-item', drag === i && 'dragging')}
            draggable={!p.busy}
            onDragStart={e => {
              setDrag(i);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragEnd={() => setDrag(null)}
            onDragOver={e => {
              e.preventDefault();
              if (drag != null && drag !== i) {
                move(drag, i);
                setDrag(i);
              }
            }}
            onDrop={e => e.preventDefault()}
          >
            <button
              type="button"
              className="ps-img"
              disabled={p.busy}
              aria-label={i === 0 ? 'Cover photo' : 'Make cover photo'}
              title={i === 0 ? 'Cover photo' : 'Make cover'}
              onClick={() => move(i, 0)}
            >
              <img src={it.url} alt="" draggable={false} />
            </button>
            {i === 0 && <span className="ps-cover">Cover</span>}
            {!p.busy && (
              <button type="button" className="ps-remove" aria-label="Remove photo" onClick={() => p.onChange(p.items.filter(x => x !== it))}>
                {Icon.close()}
              </button>
            )}
          </div>
        ))}
        {Array.from({length: reading}, (_, i) => (
          <div key={`reading-${i}`} className="ps-item ps-reading" aria-hidden="true" />
        ))}
        {p.items.length < MAX_PHOTOS && !p.busy && (
          <label className="ps-add">
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={e => {
                const input = e.currentTarget;
                void add(input.files).then(() => (input.value = ''));
              }}
            />
            {Glyph.photo()}
            <span>Add</span>
          </label>
        )}
      </div>
      <p className="dk-list-foot">
        {p.items.length ? 'Tap a photo to make it the cover. Drag to reorder.' : 'Add photos. Clear, well-lit shots sell faster.'}
      </p>
    </section>
  );
}
