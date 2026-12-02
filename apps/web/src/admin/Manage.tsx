import {me, token} from '../lib/api';
import {Shell} from '../components/Shell';
import {owner, staff} from '../lib/session';
import {onCleanup, onMount, Show, type JSX} from 'solid-js';
import {Navigate, useLocation, useNavigate} from '@solidjs/router';
import {applyTheme, Button, Container, Segmented} from '@ex-operato/design-kit';

const TABS = [
  {value: '/manage', label: 'Inventory'},
  {value: '/manage/users', label: 'People'},
  {value: '/manage/settings', label: 'Settings'},
] as const;

type Tab = (typeof TABS)[number]['value'];

export default function Manage(p: {children?: JSX.Element}) {
  const location = useLocation();
  const navigate = useNavigate();
  onMount(() => applyTheme({variant: 'app'}));
  onCleanup(() => applyTheme({variant: 'site'}));

  const tab = () => (TABS.find(t => t.value === location.pathname.replace(/\/$/, ''))?.value ?? '/manage') as Tab;

  return (
    <Show when={token()} fallback={<Navigate href={`/login?next=${encodeURIComponent(location.pathname)}`} />}>
      <Show when={me()}>
        <Show when={staff()} fallback={<Navigate href="/" />}>
          <Shell
            end={
              <Button variant="plain" href="/">
                View Store
              </Button>
            }
          >
            <Container>
              <Show when={owner()}>
                <div class="manage-tabs">
                  <Segmented label="Section" value={tab()} options={TABS} onChange={v => navigate(v)} />
                </div>
              </Show>
              {p.children}
            </Container>
          </Shell>
        </Show>
      </Show>
    </Show>
  );
}
