import {create} from 'zustand';
import type {Me} from '@wc/shared';
import {storage} from '@ex-operato/design-kit';

const TOKEN_KEY = 'wc.token';

type AuthState = {token: string | null; me: Me | undefined; meLoading: boolean};

const initialToken = storage.get(TOKEN_KEY);
export const useAuth = create<AuthState>(() => ({token: initialToken, me: undefined, meLoading: !!initialToken}));

const token = () => useAuth.getState().token;
export const me = () => useAuth.getState().me;
export const useMe = () => useAuth(s => s.me);

export function setToken(t: string | null) {
  storage.set(TOKEN_KEY, t);
  useAuth.setState({token: t});
}

export const setMe = (m: Me | undefined) => useAuth.setState({me: m, meLoading: false});

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type FieldErrors = {formErrors?: string[]; fieldErrors?: Record<string, string[] | undefined>};

function messageOf(data: unknown, fallback: string): string {
  const m = (data as {message?: unknown})?.message;
  if (typeof m === 'string') return m;
  if (Array.isArray(m) && typeof m[0] === 'string') return m[0];
  const f = m as FieldErrors | undefined;
  return f?.formErrors?.[0] ?? Object.values(f?.fieldErrors ?? {}).flat()[0] ?? fallback;
}

export async function api<T = unknown>(path: string, init: {method?: string; body?: unknown; raw?: Blob; keepalive?: boolean} = {}): Promise<T> {
  const t = token();
  const res = await fetch(`/api${path}`, {
    method: init.method ?? (init.body !== undefined || init.raw ? 'POST' : 'GET'),
    headers: {
      ...(init.raw ? {'Content-Type': init.raw.type} : init.body !== undefined ? {'Content-Type': 'application/json'} : {}),
      ...(t ? {Authorization: `Bearer ${t}`} : {}),
    },
    body: init.raw ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    keepalive: init.keepalive,
  });
  if (res.status === 401 && t) setToken(null);
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status === 413 ? 'That file is too large.' : res.status >= 500 ? 'Something went wrong. Try again.' : res.statusText;
    throw new ApiError(res.status, messageOf(data, fallback));
  }
  return data as T;
}

let meRun = 0;
async function loadMe(t: string | null) {
  const run = ++meRun;
  if (!t) return useAuth.setState({me: undefined, meLoading: false});
  useAuth.setState({meLoading: true});
  const m = await api<Me>('/auth/me').catch(() => undefined);
  if (run === meRun) useAuth.setState({me: m, meLoading: false});
}

void loadMe(initialToken);
useAuth.subscribe((s, prev) => s.token !== prev.token && void loadMe(s.token));
