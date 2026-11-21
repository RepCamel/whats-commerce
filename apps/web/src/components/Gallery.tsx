import {Photo} from './Photo';
import {Glyph} from '../lib/icons';
import {Icon, IconButton} from '@ex-operato/design-kit';
import {photoUrl, type Photo as PhotoT} from '@wc/shared';
import {createSignal, For, onCleanup, Show} from 'solid-js';

export function Gallery(p: {photos: PhotoT[]; alt: string}) {
  const [index, setIndex] = createSignal(0);
  const [zoom, setZoom] = createSignal(false);
  let track!: HTMLDivElement;
  let dialog!: HTMLDialogElement;

  const go = (i: number, smooth = true) => {
    const n = Math.max(0, Math.min(p.photos.length - 1, i));
    track.scrollTo({left: n * track.clientWidth, behavior: smooth ? 'smooth' : 'auto'});
    setIndex(n);
  };
  const onScroll = () => setIndex(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));

  const open = () => {
    setZoom(true);
    dialog.showModal();
  };
  const close = () => dialog.close();
  const onKey = (e: KeyboardEvent) => {
    if (!zoom()) return;
    if (e.key === 'ArrowRight') setIndex(i => Math.min(p.photos.length - 1, i + 1));
    if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1));
  };
  document.addEventListener('keydown', onKey);
  onCleanup(() => document.removeEventListener('keydown', onKey));

  return (
    <div class="gallery">
      <div class="gallery-stage">
        <Show when={p.photos.length > 0} fallback={<Photo alt={p.alt} class="gallery-empty" />}>
          <div class="gallery-track" ref={track} onScroll={onScroll}>
            <For each={p.photos}>
              {(ph, i) => (
                <button type="button" class="gallery-slide" onClick={open} aria-label={`View photo ${i() + 1} of ${p.photos.length}`}>
                  <Photo id={ph.id} alt={i() === 0 ? p.alt : ''} eager={i() === 0} />
                </button>
              )}
            </For>
          </div>
        </Show>
        <Show when={p.photos.length > 1}>
          <button type="button" class="gallery-nav prev" aria-label="Previous photo" disabled={index() === 0} onClick={() => go(index() - 1)}>
            {Glyph.back()}
          </button>
          <button
            type="button"
            class="gallery-nav next"
            aria-label="Next photo"
            disabled={index() === p.photos.length - 1}
            onClick={() => go(index() + 1)}
          >
            {Icon.chevron()}
          </button>
          <div class="gallery-dots" aria-hidden="true">
            <For each={p.photos}>{(_, i) => <span classList={{on: i() === index()}} />}</For>
          </div>
        </Show>
      </div>
      <Show when={p.photos.length > 1}>
        <div class="gallery-thumbs">
          <For each={p.photos}>
            {(ph, i) => (
              <button type="button" aria-label={`Photo ${i() + 1}`} aria-current={i() === index()} onClick={() => go(i())}>
                <Photo id={ph.id} alt="" />
              </button>
            )}
          </For>
        </div>
      </Show>
      <dialog
        ref={dialog}
        class="lightbox"
        onClose={() => {
          setZoom(false);
          go(index(), false);
        }}
        onClick={e => e.target === dialog && close()}
      >
        <Show when={zoom() && p.photos[index()]}>{ph => <img src={photoUrl(ph().id)} alt={p.alt} width={ph().width} height={ph().height} />}</Show>
        <IconButton label="Close" class="lightbox-close" onClick={close}>
          {Icon.close()}
        </IconButton>
        <Show when={p.photos.length > 1}>
          <span class="lightbox-count">
            {index() + 1} / {p.photos.length}
          </span>
          <button type="button" class="gallery-nav prev" aria-label="Previous photo" disabled={index() === 0} onClick={() => setIndex(index() - 1)}>
            {Glyph.back()}
          </button>
          <button
            type="button"
            class="gallery-nav next"
            aria-label="Next photo"
            disabled={index() === p.photos.length - 1}
            onClick={() => setIndex(index() + 1)}
          >
            {Icon.chevron()}
          </button>
        </Show>
      </dialog>
    </div>
  );
}
