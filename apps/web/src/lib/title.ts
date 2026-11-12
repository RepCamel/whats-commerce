import {store} from './session';
import {createEffect} from 'solid-js';

export function useTitle(title: () => string | undefined) {
  createEffect(() => {
    const name = store()?.name;
    const t = title();
    document.title = t && name ? `${t} · ${name}` : (t ?? name ?? 'Store');
  });
}
