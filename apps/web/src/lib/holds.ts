import {api, me} from './api';
import {createResource} from 'solid-js';
import type {Listing} from '@wc/shared';

const [holds, {mutate, refetch}] = createResource(
  () => me()?.id,
  () => api<Listing[]>('/holds'),
);
export {holds, refetch as refetchHolds};

export const clearHolds = () => mutate(undefined);
