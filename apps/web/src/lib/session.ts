import {clearSaved} from './saved';
import {createResource} from 'solid-js';
import {api, me, setMe, setToken} from './api';
import {isStaff, type Session, type Site} from '@wc/shared';

export const [site, {mutate: setSite}] = createResource(() => api<Site>('/site'));

export const staff = () => isStaff(me()?.role);
export const owner = () => me()?.role === 'owner';

export function signIn(s: Session) {
  setToken(s.token);
  setMe(s.user);
}

export function signOut() {
  setToken(null);
  setMe(undefined);
  clearSaved();
}

export const store = () => {
  const s = site();
  return s?.installed ? s : undefined;
};
