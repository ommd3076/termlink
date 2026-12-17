import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PublicApiError, reportDrop } from '../../lib/publicApi';
import './ReportDialog.css';

const MAX_REASON = 500;

interface ReportDialogProps {
  code: string;
  open: boolean;
  onClose: () => void;
}

type Phase = 'form' | 'sending' | 'sent';

/** Native dialog: Escape and the backdrop close it. Sending a report never deletes anything. */
export function ReportDialog({ code, open, onClose }: ReportDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [phase, setPhase] = useState<Phase>('form');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setPhase('form');
      setError(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = reason.trim();
    if (!text || phase === 'sending') return;
    setPhase('sending');
    setError(null);
    try {
      await reportDrop(code, text);
      setPhase('sent');
      setReason('');
    } catch (err: unknown) {
      setError(err instanceof PublicApiError ? err.message : 'The report could not be sent. Try again.');
      setPhase('form');
    }
  };

  return (
    <dialog ref={ref} className="report" aria-labelledby="report-title" onClose={onClose}>
      {phase === 'sent' ? (
        <div className="report__body">
          <h2 id="report-title" className="report__title">
            Thanks for the report
          </h2>
          <p className="report__text">We will review this drop. Thanks for keeping Termlink clean.</p>
          <div className="report__actions">
            <button type="button" className="btn-primary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      ) : (
        <form className="report__body" onSubmit={onSubmit} noValidate>
          <h2 id="report-title" className="report__title">
            Report this drop
          </h2>
          <label className="field-label" htmlFor="report-reason">
            What is wrong with it?
          </label>
          <textarea
            id="report-reason"
            className="report__input"
            rows={4}
            maxLength={MAX_REASON}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={phase === 'sending'}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'report-error' : undefined}
          />
          <p className="report__count">
            {reason.length} / {MAX_REASON}
          </p>
          {error && (
            <p id="report-error" role="alert" className="report__error">
              {error}
            </p>
          )}
          <div className="report__actions">
            <button type="button" className="btn-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={phase === 'sending' || !reason.trim()}>
              {phase === 'sending' ? 'Sending…' : 'Send report'}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
