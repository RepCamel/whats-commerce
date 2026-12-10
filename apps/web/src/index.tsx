import '@ex-operato/design-kit/styles.css';
import './styles.css';
import {me} from './lib/api';
import Auth from './pages/Auth';
import Saved from './pages/Saved';
import Setup from './pages/Setup';
import Users from './admin/Users';
import Manage from './admin/Manage';
import {render} from 'solid-js/web';
import Invite from './pages/Invite';
import Catalog from './pages/Catalog';
import Settings from './admin/Settings';
import {Shell} from './components/Shell';
import Inventory from './admin/Inventory';
import Purchases from './admin/Purchases';
import UserDetail from './admin/UserDetail';
import ListingPage from './pages/ListingPage';
import MembersOnly from './pages/MembersOnly';
import {locked, owner, site} from './lib/session';
import PurchaseDetail from './admin/PurchaseDetail';
import {Match, Show, Switch, type JSX} from 'solid-js';
import {Button, EmptyState} from '@ex-operato/design-kit';
import {Navigate, Route, Router, useLocation, type RouteSectionProps} from '@solidjs/router';

function Root(p: RouteSectionProps) {
  const location = useLocation();
  const onSetup = () => location.pathname === '/setup';
  return (
    <Switch>
      <Match when={site.error && !site.latest}>
        <EmptyState title="Can’t reach the store" action={<Button onClick={() => window.location.reload()}>Try Again</Button>}>
          Check your connection and try again.
        </EmptyState>
      </Match>
      <Match when={site.latest?.installed === false && !onSetup()}>
        <Navigate href="/setup" />
      </Match>
      <Match when={site.latest?.installed === true && onSetup()}>
        <Navigate href="/" />
      </Match>
      <Match when={site.latest}>{p.children}</Match>
    </Switch>
  );
}

const Storefront = (p: {children?: JSX.Element}) => (
  <Shell>
    <Show when={!locked()} fallback={<Show when={!me.loading}>{<MembersOnly />}</Show>}>
      {p.children}
    </Show>
  </Shell>
);

render(
  () => (
    <Router root={Root}>
      <Route path="/setup" component={Setup} />
      <Route path="/login" component={() => <Auth mode="login" />} />
      <Route path="/register" component={() => <Auth mode="register" />} />
      <Route path="/i/:code" component={Invite} />
      <Route path="/p/:id" component={(p: RouteSectionProps) => <Navigate href={`/manage/purchases/${p.params.id}`} />} />
      <Route path="/u/:id" component={(p: RouteSectionProps) => <Navigate href={`/manage/users/${p.params.id}`} />} />
      <Route path="/manage" component={Manage}>
        <Route path="/" component={Inventory} />
        <Route path="/purchases" component={Purchases} />
        <Route path="/purchases/:id" component={PurchaseDetail} />
        <Route path="/users" component={Users} />
        <Route path="/users/:id" component={UserDetail} />
        <Route
          path="/settings"
          component={() => (
            <Show when={owner()} fallback={<Navigate href="/manage" />}>
              <Settings />
            </Show>
          )}
        />
      </Route>
      <Route path="/" component={Storefront}>
        <Route path="/" component={Catalog} />
        <Route path="/w/:id" component={ListingPage} />
        <Route path="/saved" component={Saved} />
        <Route path="*" component={() => <Navigate href="/" />} />
      </Route>
    </Router>
  ),
  document.getElementById('root')!,
);
