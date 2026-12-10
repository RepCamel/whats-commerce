import {createSignal, onCleanup} from 'solid-js';

export function useNow(every = 1000) {
  const [now, setNow] = createSignal(Date.now());
  const t = setInterval(() => setNow(Date.now()), every);
  onCleanup(() => clearInterval(t));
  return now;
}
