import { useEffect, useState } from 'react';
import { CopyButton } from '../CopyButton';
import { UploadTool } from '../../../site/UploadTool';
import { describeExpiry } from '../../lib/countdown';
import { dropCommands } from '../../lib/dropCommands';
import { formatBytes } from '../../lib/format';
import { deleteDrop, getMyDrops, PublicApiError } from '../../lib/publicApi';
import type { MyDrop, SessionUser } from '../../lib/publicTypes';

interface SignedInHomeProps {
  user: SessionUser;
}

/** Upload tool first (the one task here), then the drops this account owns. */
export function SignedInHome({ user }: SignedInHomeProps) {
  return (
    <div className="signed-in">
      <section className="signed-in__section" aria-labelledby="new-drop-title">
        <h1 id="new-drop-title" className="signed-in__title">
          {user.display_name ? `Hi, ${user.display_name}` : 'New drop'}
        </h1>
        <UploadTool />
      </section>
      <MyDrops />
    </div>
  );
}

type Loaded = { state: 'loading' } | { state: 'ready'; drops: MyDrop[] } | { state: 'error' };

function MyDrops() {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMyDrops()
      .then((drops) => {
        if (!cancelled) setLoaded({ state: 'ready', drops });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ state: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const remove = async (code: string) => {
    setError(null);
    try {
      await deleteDrop(code);
      setLoaded((cur) => (cur.state === 'ready' ? { state: 'ready', drops: cur.drops.filter((d) => d.code !== code) } : cur));
    } catch (err: unknown) {
      setError(err instanceof PublicApiError ? err.message : 'Could not delete that drop. Try again.');
    }
  };

  return (
    <section className="signed-in__section" aria-labelledby="my-drops-title">
      <h2 id="my-drops-title" className="section-title">
        Your drops
      </h2>

      {loaded.state === 'loading' && (
        <p className="signed-in__status" role="status" aria-busy="true">
          Loading your drops…
        </p>
      )}
      {loaded.state === 'error' && (
        <p className="signed-in__status signed-in__status--error" role="alert">
          Couldn&apos;t load your drops. Reload the page to try again.
        </p>
      )}
      {loaded.state === 'ready' && loaded.drops.length === 0 && (
        <p className="signed-in__status">No drops yet. Your drops appear here after you make one above.</p>
      )}
      {loaded.state === 'ready' && loaded.drops.length > 0 && (
        <ul className="my-drops hairline-card">
          {loaded.drops.map((drop) => (
            <MyDropRow key={drop.code} drop={drop} onDelete={() => void remove(drop.code)} />
          ))}
        </ul>
      )}
      {error && (
        <p className="signed-in__status signed-in__status--error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function MyDropRow({ drop, onDelete }: { drop: MyDrop; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const commands = dropCommands(window.location.origin, drop.code);
  const facts = [
    `${drop.file_count} ${drop.file_count === 1 ? 'file' : 'files'}`,
    formatBytes(drop.total_bytes),
    `${drop.pull_count} ${drop.pull_count === 1 ? 'pull' : 'pulls'}`,
    describeExpiry(drop.expires_at),
  ].join(' · ');

  return (
    <li className="my-drops__row">
      <div className="my-drops__text">
        <span className="my-drops__line">
          <span className="mono my-drops__code">{drop.code}</span>
          {drop.title && <span className="my-drops__title">{drop.title}</span>}
        </span>
        <span className="my-drops__facts">{facts}</span>
      </div>
      <div className="my-drops__actions">
        {confirming ? (
          <>
            <button type="button" className="btn-quiet" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button type="button" className="btn-secondary my-drops__danger" onClick={onDelete}>
              Delete {drop.code}
            </button>
          </>
        ) : (
          <>
            <CopyButton label="Copy command" text={commands.powershell} compact />
            <button type="button" className="btn-quiet my-drops__danger" onClick={() => setConfirming(true)}>
              Delete
            </button>
          </>
        )}
      </div>
    </li>
  );
}
