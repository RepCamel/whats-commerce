import {staff} from '../lib/session';
import {api, useAuth} from '../lib/api';
import type {Listing} from '@wc/shared';
import {refetchCatalog} from '../lib/catalog';
import {createResourceStore} from '@ex-operato/design-kit';

export const inventory = createResourceStore(() => api<Listing[]>('/listings?all=1'), {key: staff, watch: [useAuth]});

export function refreshListings() {
  void inventory.load();
  void refetchCatalog();
}
