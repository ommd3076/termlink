import { useEffect, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { Dashboard } from './components/Dashboard';
import { AppHome } from './components/app/AppHome';
import { DropPage } from './components/drop/DropPage';
import { NotFound } from './components/NotFound';
import { parseRoute, titleForRoute, type Route } from './lib/route';

function currentRoute(): Route {
  return parseRoute(window.location.pathname);
}

export default function App() {
  const [route] = useState<Route>(currentRoute);

  useEffect(() => {
    document.title = titleForRoute(route);
  }, [route]);

  switch (route.kind) {
    case 'admin':
      return (
        <AuthGate>
          <Dashboard />
        </AuthGate>
      );
    case 'app':
      return <AppHome />;
    case 'drop':
      return <DropPage code={route.code} />;
    default:
      return <NotFound />;
  }
}
