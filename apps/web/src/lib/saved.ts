import {api, me} from './api';
import {createResource} from 'solid-js';
import type {Listing} from '@wc/shared';

const [saved, {mutate}] = createResource(
  () => me()?.id,
  () => api<Listing[]>('/saved'),
);
export {saved};

export const clearSaved = () => mutate(undefined);

export const isSaved = (id: string) => !!saved()?.some(l => l.id === id);

export async function toggleSaved(l: Listing) {
  const was = isSaved(l.id);
  const before = saved() ?? [];
  mutate(was ? before.filter(x => x.id !== l.id) : [l, ...before]);
  try {
    await api(`/saved/${l.id}`, {method: was ? 'DELETE' : 'PUT'});
  } catch (e) {
    mutate(before);
    throw e;
  }
}
