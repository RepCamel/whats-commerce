import {useAuth} from '../lib/api';
import {Shell} from '../components/Shell';
import {Redirect, useLocation} from 'wouter';
import {useEffect, type ReactNode} from 'react';
import {useOwner, useStaff} from '../lib/session';
import {applyTheme, Container, Segmented} from '@ex-operato/design-kit';

const TABS = [
  {value: '/manage', label: 'Inventory'},
  {value: '/manage/purchases', label: 'Purchases'},
  {value: '/manage/users', label: 'People'},
  {value: '/manage/settings', label: 'Settings'},
] as const;

type Tab = (typeof TABS)[number]['value'];

const ADMIN_TABS = TABS.filter(t => t.value !== '/manage/settings');

export default function Manage(p: {children?: ReactNode}) {
  const [pathname, navigate] = useLocation();
  const token = useAuth(s => s.token);
  const me = useAuth(s => s.me);
  const staff = useStaff();
  const owner = useOwner();
  useEffect(() => {
    applyTheme({variant: 'app'});
    return () => applyTheme({variant: 'site'});
  }, []);

  const tab = ([...TABS].reverse().find(t => pathname.startsWith(t.value))?.value ?? '/manage') as Tab;

  if (!token) return <Redirect to={`/login?next=${encodeURIComponent(pathname)}`} />;
  if (!me) return null;
  if (!staff) return <Redirect to="/" />;
  return (
    <Shell>
      <Container>
        <div className="manage-tabs">
          <Segmented label="Section" value={tab} options={owner ? TABS : ADMIN_TABS} onChange={v => navigate(v)} />
        </div>
        {p.children}
      </Container>
    </Shell>
  );
}
