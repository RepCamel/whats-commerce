import {api, me, useAuth} from './api';
import type {Listing} from '@wc/shared';
import {createResourceStore} from '@ex-operato/design-kit';

export const saved = createResourceStore(() => api<Listing[]>('/saved'), {key: () => me()?.id, watch: [useAuth]});

export const clearSaved = () => saved.mutate(undefined);

export const useIsSaved = (id: string) => saved(s => !!s.data?.some(l => l.id === id));

export async function toggleSaved(l: Listing) {
  const before = saved.getState().data ?? [];
  const was = before.some(x => x.id === l.id);
  saved.mutate(was ? before.filter(x => x.id !== l.id) : [l, ...before]);
  try {
    await api(`/saved/${l.id}`, {method: was ? 'DELETE' : 'PUT'});
  } catch (e) {
    saved.mutate(before);
    throw e;
  }
}
