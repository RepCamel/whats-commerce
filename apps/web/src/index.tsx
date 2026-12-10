import '@ex-operato/design-kit/styles.css';
import './styles.css';
import Auth from './pages/Auth';
import Saved from './pages/Saved';
import Setup from './pages/Setup';
import Users from './admin/Users';
import Manage from './admin/Manage';
import {render} from 'solid-js/web';
import Catalog from './pages/Catalog';
import Settings from './admin/Settings';
import {Shell} from './components/Shell';
import {owner, site} from './lib/session';
import Inventory from './admin/Inventory';
import ListingPage from './pages/ListingPage';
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

const Storefront = (p: {children?: JSX.Element}) => <Shell>{p.children}</Shell>;

render(
  () => (
    <Router root={Root}>
      <Route path="/setup" component={Setup} />
      <Route path="/login" component={() => <Auth mode="login" />} />
      <Route path="/register" component={() => <Auth mode="register" />} />
      <Route path="/manage" component={Manage}>
        <Route path="/" component={Inventory} />
        <Route path="/users" component={Users} />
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
