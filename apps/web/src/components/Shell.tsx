import {me} from '../lib/api';
import {Glyph} from '../lib/icons';
import {waLink} from '../lib/whatsapp';
import {PasswordSheet} from './PasswordSheet';
import {signOut, staff, store} from '../lib/session';
import {createSignal, Show, type JSX} from 'solid-js';
import {useLocation, useNavigate} from '@solidjs/router';
import {
  Avatar,
  Brand,
  Button,
  Footer,
  IconButton,
  Menu,
  MenuHeader,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  Navbar,
} from '@ex-operato/design-kit';

function Account() {
  const navigate = useNavigate();
  const location = useLocation();
  const [password, setPassword] = createSignal(false);
  return (
    <Show
      when={me()}
      fallback={
        <Show when={!me.loading}>
          <Button variant="plain" href={`/login?next=${encodeURIComponent(location.pathname)}`}>
            Sign In
          </Button>
        </Show>
      }
    >
      {user => (
        <>
          <Show when={!staff()}>
            <IconButton label="Saved" onClick={() => navigate('/saved')}>
              {Glyph.heart()}
            </IconButton>
          </Show>
          <Menu trigger={t => <MenuTrigger {...t} avatar={<Avatar name={user().username} size={28} />} />} minWidth={220}>
            <MenuHeader title={user().username} detail={user().role === 'owner' ? 'Store owner' : user().role === 'admin' ? 'Admin' : 'Signed in'} />
            <MenuSeparator />
            <Show
              when={staff()}
              fallback={
                <MenuItem href="/saved" active={location.pathname === '/saved'}>
                  Saved
                </MenuItem>
              }
            >
              <MenuLabel>Store</MenuLabel>
              <MenuItem href="/" active={!location.pathname.startsWith('/manage')}>
                View Store
              </MenuItem>
              <MenuItem href="/manage" active={location.pathname.startsWith('/manage')}>
                Manage Store
              </MenuItem>
            </Show>
            <MenuSeparator />
            <MenuLabel>Account</MenuLabel>
            <MenuItem onSelect={() => setPassword(true)}>Change Password…</MenuItem>
            <MenuSeparator />
            <MenuItem
              danger
              onSelect={() => {
                signOut();
                navigate('/');
              }}
            >
              Sign Out
            </MenuItem>
          </Menu>
          <PasswordSheet open={password()} onClose={() => setPassword(false)} />
        </>
      )}
    </Show>
  );
}

export function Shell(p: {children: JSX.Element; end?: JSX.Element}) {
  return (
    <>
      <Navbar tone="blur" brand={<Brand href="/" name={store()?.name ?? ''} />}>
        {p.end}
        <Account />
      </Navbar>
      {p.children}
      <Footer
        start={`© ${new Date().getFullYear()} ${store()?.name ?? ''}`}
        links={store() ? [{label: 'Message us on WhatsApp', href: waLink(store()!.whatsapp, 'Hi!'), rel: 'noopener'}] : []}
      />
    </>
  );
}
