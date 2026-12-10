import {clearSaved} from './saved';
import {clearHolds} from './holds';
import {createResource} from 'solid-js';
import {api, me, setMe, setToken} from './api';
import {hasScope, isStaff, type Session, type Site} from '@wc/shared';

export const [site, {mutate: setSite}] = createResource(() => api<Site>('/site'));

export const staff = () => isStaff(me()?.role);
export const owner = () => me()?.role === 'owner';

export const locked = () => !!store()?.private && !me();

export const holdsOffered = () => {
  const policy = store()?.reservations ?? 'off';
  if (policy === 'off' || staff()) return false;
  return policy === 'everyone' || hasScope(me(), 'canReserve');
};

export function signIn(s: Session) {
  setToken(s.token);
  setMe(s.user);
}

export function signOut() {
  void api('/auth/logout', {method: 'POST'}).catch(() => {});
  setToken(null);
  setMe(undefined);
  clearSaved();
  clearHolds();
}

export const store = () => {
  const s = site();
  return s?.installed ? s : undefined;
};
