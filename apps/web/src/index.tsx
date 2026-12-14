import '@ex-operato/design-kit/styles.css';
import './styles.css';
import Auth from './pages/Auth';
import Saved from './pages/Saved';
import Setup from './pages/Setup';
import Users from './admin/Users';
import {useAuth} from './lib/api';
import Manage from './admin/Manage';
import Invite from './pages/Invite';
import Catalog from './pages/Catalog';
import Settings from './admin/Settings';
import {Shell} from './components/Shell';
import Inventory from './admin/Inventory';
import Purchases from './admin/Purchases';
import {createRoot} from 'react-dom/client';
import UserDetail from './admin/UserDetail';
import {site, useOwner} from './lib/session';
import ListingPage from './pages/ListingPage';
import PurchaseDetail from './admin/PurchaseDetail';
import ListingEdit, {NewListing} from './admin/ListingEdit';
import {StrictMode, useEffect, type ReactNode} from 'react';
import {Redirect, Route, Switch, useLocation, useParams} from 'wouter';
import {Button, EmptyState, interceptLinks} from '@ex-operato/design-kit';

function Root(p: {children: ReactNode}) {
  const [pathname, navigate] = useLocation();
  const {data, error} = site();
  useEffect(() => interceptLinks(navigate), [navigate]);
  const onSetup = pathname === '/setup';
  if (error && !data)
    return (
      <EmptyState title="Can’t reach the store" action={<Button onClick={() => window.location.reload()}>Try Again</Button>}>
        Check your connection and try again.
      </EmptyState>
    );
  if (data?.installed === false && !onSetup) return <Redirect to="/setup" />;
  if (data?.installed === true && onSetup) return <Redirect to="/" />;
  return data ? p.children : null;
}

function Storefront(p: {children?: ReactNode}) {
  const me = useAuth(s => s.me);
  const meLoading = useAuth(s => s.meLoading);
  if (me) return <Shell>{p.children}</Shell>;
  return meLoading ? null : <Auth gate />;
}

function OwnerOnly(p: {children: ReactNode}) {
  return useOwner() ? p.children : <Redirect to="/manage" />;
}

function RedirectWithId(p: {to: (id: string) => string}) {
  const {id} = useParams<{id: string}>();
  return <Redirect to={p.to(id)} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root>
      <Switch>
        <Route path="/setup" component={Setup} />
        <Route path="/login">
          <Auth />
        </Route>
        <Route path="/i/:code" component={Invite} />
        <Route path="/p/:id">
          <RedirectWithId to={id => `/manage/purchases/${id}`} />
        </Route>
        <Route path="/u/:id">
          <RedirectWithId to={id => `/manage/users/${id}`} />
        </Route>
        <Route path="/manage/*?">
          <Manage>
            <Switch>
              <Route path="/manage" component={Inventory} />
              <Route path="/manage/listings/new" component={NewListing} />
              <Route path="/manage/listings/:id" component={ListingEdit} />
              <Route path="/manage/purchases" component={Purchases} />
              <Route path="/manage/purchases/:id" component={PurchaseDetail} />
              <Route path="/manage/users" component={Users} />
              <Route path="/manage/users/:id" component={UserDetail} />
              <Route path="/manage/settings">
                <OwnerOnly>
                  <Settings />
                </OwnerOnly>
              </Route>
            </Switch>
          </Manage>
        </Route>
        <Route>
          <Storefront>
            <Switch>
              <Route path="/" component={Catalog} />
              <Route path="/w/:id" component={ListingPage} />
              <Route path="/saved" component={Saved} />
              <Route>
                <Redirect to="/" />
              </Route>
            </Switch>
          </Storefront>
        </Route>
      </Switch>
    </Root>
  </StrictMode>,
);
