import {api, me} from './api';
import {store} from './session';
import {createResource} from 'solid-js';
import type {Listing} from '@wc/shared';

const [catalog, {refetch, mutate}] = createResource(
  () => (store() && me()?.id) || false,
  () => api<Listing[]>('/listings'),
);
export {catalog, refetch as refetchCatalog};

export const cached = (id: string) => catalog.latest?.find(l => l.id === id);

export function forget(id: string) {
  mutate(list => list?.filter(l => l.id !== id));
}
