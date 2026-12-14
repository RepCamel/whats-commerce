import {site, store} from './session';
import {api, me, useAuth} from './api';
import type {Listing} from '@wc/shared';
import {createResourceStore} from '@ex-operato/design-kit';

export const catalog = createResourceStore(() => api<Listing[]>('/listings'), {
  key: () => (store() && me()?.id) || false,
  watch: [useAuth, site],
});

export const refetchCatalog = () => catalog.load();

export const cached = (id: string) => catalog.getState().data?.find(l => l.id === id);

export function forget(id: string) {
  catalog.mutate(list => list?.filter(l => l.id !== id));
}
