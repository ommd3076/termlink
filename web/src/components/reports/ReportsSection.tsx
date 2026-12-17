import { useState } from 'react';
import { useApi } from '../../lib/ApiContext';
import { isUnauthorized } from '../../lib/api';
import { formatRelative } from '../../lib/format';
import type { ReportItem } from '../../lib/types';
import './ReportsSection.css';

type Loaded = { state: 'idle' } | { state: 'loading' } | { state: 'ready'; items: ReportItem[] } | { state: 'error' };

/** Reports from the public drop page. Collapsed until opened; loads when first opened. */
export function ReportsSection() {
  const { api, signOut } = useApi();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState<Loaded>({ state: 'idle' });
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoaded({ state: 'loading' });
    try {
      setLoaded({ state: 'ready', items: await api.listReports() });
    } catch (err: unknown) {
      if (isUnauthorized(err)) return signOut();
      setLoaded({ state: 'error' });
    }
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && loaded.state === 'idle') void load();
  };

  const dismiss = async (id: number) => {
    setNotice(null);
    try {
      await api.dismissReport(id);
      setLoaded((cur) => (cur.state === 'ready' ? { state: 'ready', items: cur.items.filter((r) => r.id !== id) } : cur));
    } catch (err: unknown) {
      if (isUnauthorized(err)) return signOut();
      setNotice("Couldn't dismiss that report. Try again.");
    }
  };

  const hide = async (code: string) => {
    setNotice(null);
    try {
      await api.patchDrop(code, { hidden: true });
      setNotice(`Drop ${code} is hidden from the public.`);
    } catch (err: unknown) {
      if (isUnauthorized(err)) return signOut();
      setNotice(`Couldn't hide drop ${code}. Try again.`);
    }
  };

  return (
    <section className="reports" aria-labelledby="reports-title">
      <h2 id="reports-title" className="reports__heading">
        <button type="button" className="reports__toggle" aria-expanded={open} aria-controls="reports-panel" onClick={toggle}>
          <span className={`reports__caret${open ? ' reports__caret--open' : ''}`} aria-hidden="true">
            ›
          </span>
          Reports
        </button>
      </h2>

      {open && (
        <div id="reports-panel" className="reports__panel">
          {loaded.state === 'loading' && <p className="reports__status" aria-busy="true">Loading reports…</p>}
          {loaded.state === 'error' && (
            <p className="reports__status reports__status--error" role="alert">
              Couldn&apos;t load reports. <button type="button" className="btn-quiet" onClick={() => void load()}>Try again</button>
            </p>
          )}
          {loaded.state === 'ready' && loaded.items.length === 0 && (
            <p className="reports__status">No open reports.</p>
          )}
          {loaded.state === 'ready' && loaded.items.length > 0 && (
            <ul className="reports__list hairline-card">
              {loaded.items.map((r) => (
                <li key={r.id} className="reports__row">
                  <div className="reports__text">
                    <span className="reports__line">
                      <a className="mono reports__code" href={`/${r.drop_slug}`} target="_blank" rel="noopener noreferrer">
                        {r.drop_slug}
                      </a>
                      <span className="reports__time">{formatRelative(r.created_at)}</span>
                    </span>
                    <span className="reports__reason">{r.reason}</span>
                  </div>
                  <div className="reports__actions">
                    <button type="button" className="btn-quiet" onClick={() => void hide(r.drop_slug)}>
                      Hide drop
                    </button>
                    <button type="button" className="btn-secondary" onClick={() => void dismiss(r.id)}>
                      Dismiss
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {notice && (
            <p className="reports__status" role="status">
              {notice}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
