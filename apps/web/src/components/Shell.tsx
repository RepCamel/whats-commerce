import {useMe} from '../lib/api';
import {useLocation} from 'wouter';
import {Glyph} from '../lib/icons';
import {waLink} from '../lib/whatsapp';
import {PasswordSheet} from './PasswordSheet';
import {useState, type ReactNode} from 'react';
import {signOut, useStaff, useStore} from '../lib/session';
import {Avatar, Brand, Footer, IconButton, Menu, MenuHeader, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Navbar} from '@ex-operato/design-kit';

function Account() {
  const [pathname, navigate] = useLocation();
  const [password, setPassword] = useState(false);
  const user = useMe();
  const staff = useStaff();
  if (!user) return null;
  return (
    <>
      {!staff && (
        <IconButton label="Saved" onClick={() => navigate('/saved')}>
          {Glyph.heart()}
        </IconButton>
      )}
      <Menu trigger={t => <MenuTrigger {...t} avatar={<Avatar name={user.username} size={28} />} />} minWidth={220}>
        <MenuHeader title={user.username} detail={user.role === 'owner' ? 'Store owner' : user.role === 'admin' ? 'Admin' : 'Signed in'} />
        <MenuSeparator />
        {staff ? (
          <>
            <MenuLabel>Store</MenuLabel>
            <MenuItem href="/" active={!pathname.startsWith('/manage')}>
              View Store
            </MenuItem>
            <MenuItem href="/manage" active={pathname.startsWith('/manage')}>
              Manage Store
            </MenuItem>
          </>
        ) : (
          <MenuItem href="/saved" active={pathname === '/saved'}>
            Saved
          </MenuItem>
        )}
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
      <PasswordSheet open={password} onClose={() => setPassword(false)} />
    </>
  );
}

export function Shell(p: {children: ReactNode; end?: ReactNode}) {
  const store = useStore();
  return (
    <>
      <Navbar tone="blur" brand={<Brand href="/" name={store?.name ?? ''} />}>
        {p.end}
        <Account />
      </Navbar>
      {p.children}
      <Footer
        start={`© ${new Date().getFullYear()} ${store?.name ?? ''}`}
        links={store ? [{label: 'Message us on WhatsApp', href: waLink(store.whatsapp, 'Hi!'), rel: 'noopener'}] : []}
      />
    </>
  );
}
