import { AuthGate } from './components/AuthGate';
import { Dashboard } from './components/Dashboard';

export default function App() {
  return (
    <AuthGate>
      <Dashboard />
    </AuthGate>
  );
}
