import {clearSaved} from './saved';
import {clearHolds} from './holds';
import {api, me, setMe, setToken, useAuth} from './api';
import {createResourceStore} from '@ex-operato/design-kit';
import {hasScope, isStaff, type Me, type Session, type Site} from '@wc/shared';

export const site = createResourceStore(() => api<Site>('/site'));
void site.load();

export const setSite = (s: Site) => site.mutate(s);

const installed = (s: Site | undefined) => (s?.installed ? s : undefined);

export const store = () => installed(site.getState().data);
export const useStore = () => site(s => installed(s.data));

export const staff = () => isStaff(me()?.role);
export const useStaff = () => useAuth(s => isStaff(s.me?.role));
export const useOwner = () => useAuth(s => s.me?.role === 'owner');

const offered = (s: Site | undefined, m: Me | undefined) => {
  const policy = installed(s)?.reservations ?? 'off';
  if (policy === 'off' || isStaff(m?.role)) return false;
  return policy === 'everyone' || hasScope(m, 'canReserve');
};
export const useHoldsOffered = () => {
  const m = useAuth(s => s.me);
  const s = site(x => x.data);
  return offered(s, m);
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
