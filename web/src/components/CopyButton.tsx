import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import './CopyButton.css';

export interface CopyButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
}

const FEEDBACK_MS = 1600;

/** Clipboard API first, then a hidden textarea with execCommand for older contexts. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission denied or insecure context: use the fallback below.
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '0';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

export function CopyButton({ text, label = 'Copy', compact = false }: CopyButtonProps) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const onClick = async () => {
    const ok = await writeClipboard(text);
    if (!ok) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), FEEDBACK_MS);
  };

  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.6 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.6 },
      };
  const fade = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 } };

  const visibleLabel = copied ? 'Copied' : label;

  return (
    <>
      <button
        type="button"
        className={`copy-btn${compact ? ' copy-btn--compact' : ''}${copied ? ' is-copied' : ''}`}
        onClick={onClick}
      >
        <span className="copy-btn__icon" aria-hidden="true">
          <AnimatePresence mode="wait" initial={false}>
            {copied ? (
              <motion.svg
                key="check"
                viewBox="0 0 16 16"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={swap.initial}
                animate={swap.animate}
                exit={swap.exit}
                transition={reduce ? { duration: 0 } : { duration: 0.18 }}
              >
                <motion.path
                  d="M3 8.5 6.5 12 13 4.5"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={{ pathLength: 1 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.32, ease: 'easeOut' }}
                />
              </motion.svg>
            ) : (
              <motion.svg
                key="copy"
                viewBox="0 0 16 16"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={swap.initial}
                animate={swap.animate}
                exit={swap.exit}
                transition={reduce ? { duration: 0 } : { duration: 0.18 }}
              >
                <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                <path d="M3.5 10.5V3.5a1 1 0 0 1 1-1h7" />
              </motion.svg>
            )}
          </AnimatePresence>
        </span>

        {compact ? (
          <span className="visually-hidden">{visibleLabel}</span>
        ) : (
          <motion.span layout className="copy-btn__label">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={visibleLabel}
                className="copy-btn__text"
                initial={fade.initial}
                animate={fade.animate}
                exit={fade.exit}
                transition={reduce ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
              >
                {visibleLabel}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        )}
      </button>

      <span className="visually-hidden" role="status" aria-live="polite">
        {copied ? 'Copied' : ''}
      </span>
    </>
  );
}
