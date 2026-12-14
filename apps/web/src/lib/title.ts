import {useEffect} from 'react';
import {useStore} from './session';

export function useTitle(title: string | undefined) {
  const name = useStore()?.name;
  useEffect(() => {
    document.title = title && name ? `${title} · ${name}` : (title ?? name ?? 'Store');
  }, [title, name]);
}
