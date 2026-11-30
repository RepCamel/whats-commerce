import {api} from '../lib/api';
import {staff} from '../lib/session';
import {createResource} from 'solid-js';
import type {Listing} from '@wc/shared';
import {refetchCatalog} from '../lib/catalog';

const [inventory, {refetch}] = createResource(staff, () => api<Listing[]>('/listings?all=1'));
export {inventory};

export function refreshListings() {
  void refetch();
  void refetchCatalog();
}
