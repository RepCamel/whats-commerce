import {Photo} from './Photo';
import {Glyph} from '../lib/icons';
import {useEffect, useRef, useState} from 'react';
import {photoUrl, type Photo as PhotoT} from '@wc/shared';
import {cx, Icon, IconButton} from '@ex-operato/design-kit';

export function Gallery(p: {photos: PhotoT[]; alt: string}) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const count = p.photos.length;

  const go = (i: number, smooth = true) => {
    const n = Math.max(0, Math.min(count - 1, i));
    track.current?.scrollTo({left: n * track.current.clientWidth, behavior: smooth ? 'smooth' : 'auto'});
    setIndex(n);
  };
  const onScroll = () => {
    const t = track.current;
    if (t) setIndex(Math.round(t.scrollLeft / Math.max(1, t.clientWidth)));
  };

  const open = () => {
    setZoom(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex(i => Math.min(count - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex(i => Math.max(0, i - 1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [zoom, count]);

  const zoomed = zoom ? p.photos[index] : undefined;

  return (
    <div className="gallery">
      <div className="gallery-stage">
        {count > 0 ? (
          <div className="gallery-track" ref={track} onScroll={onScroll}>
            {p.photos.map((ph, i) => (
              <button key={ph.id} type="button" className="gallery-slide" onClick={open} aria-label={`View photo ${i + 1} of ${count}`}>
                <Photo id={ph.id} alt={i === 0 ? p.alt : ''} eager={i === 0} />
              </button>
            ))}
          </div>
        ) : (
          <Photo alt={p.alt} className="gallery-empty" />
        )}
        {count > 1 && (
          <>
            <button type="button" className="gallery-nav prev" aria-label="Previous photo" disabled={index === 0} onClick={() => go(index - 1)}>
              {Glyph.back()}
            </button>
            <button type="button" className="gallery-nav next" aria-label="Next photo" disabled={index === count - 1} onClick={() => go(index + 1)}>
              {Icon.chevron()}
            </button>
            <div className="gallery-dots" aria-hidden="true">
              {p.photos.map((ph, i) => (
                <span key={ph.id} className={cx(i === index && 'on')} />
              ))}
            </div>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="gallery-thumbs">
          {p.photos.map((ph, i) => (
            <button key={ph.id} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === index} onClick={() => go(i)}>
              <Photo id={ph.id} alt="" />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className="lightbox"
        onClose={() => {
          setZoom(false);
          go(index, false);
        }}
        onClick={e => e.target === dialog.current && close()}
      >
        {zoomed && <img src={photoUrl(zoomed.id)} alt={p.alt} width={zoomed.width} height={zoomed.height} />}
        <IconButton label="Close" className="lightbox-close" onClick={close}>
          {Icon.close()}
        </IconButton>
        {count > 1 && (
          <>
            <span className="lightbox-count">
              {index + 1} / {count}
            </span>
            <button type="button" className="gallery-nav prev" aria-label="Previous photo" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              {Glyph.back()}
            </button>
            <button
              type="button"
              className="gallery-nav next"
              aria-label="Next photo"
              disabled={index === count - 1}
              onClick={() => setIndex(index + 1)}
            >
              {Icon.chevron()}
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
