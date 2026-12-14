import {api, me, useAuth} from './api';
import type {Listing} from '@wc/shared';
import {createResourceStore} from '@ex-operato/design-kit';

export const holds = createResourceStore(() => api<Listing[]>('/holds'), {key: () => me()?.id, watch: [useAuth]});

export const refetchHolds = () => holds.load();

export const clearHolds = () => holds.mutate(undefined);
