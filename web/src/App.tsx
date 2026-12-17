import { AuthGate } from './components/AuthGate';
import { useApi } from './lib/ApiContext';

function DashboardPlaceholder() {
  const { signOut } = useApi();
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          height: 'var(--masthead-h)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 var(--sp-5)',
          borderBottom: 'var(--hairline)',
          background: 'var(--surface)',
        }}
      >
        <span style={{ fontWeight: 600, letterSpacing: '-0.01em' }}>Termlink</span>
        <button type="button" className="btn-ghost" onClick={signOut}>
          Sign out
        </button>
      </header>
      <main style={{ padding: 'var(--sp-5)', maxWidth: 1120, width: '100%', margin: '0 auto' }}>
        <p className="label">Control room</p>
        <p style={{ color: 'var(--ink-muted)', marginTop: 'var(--sp-2)' }}>Dashboard coming next.</p>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthGate>
      <DashboardPlaceholder />
    </AuthGate>
  );
}
