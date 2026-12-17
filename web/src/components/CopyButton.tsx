import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Icon } from './ui/Icon';
import './CopyButton.css';

export interface CopyButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
}

const FEEDBACK_MS = 1600;

/** Clipboard API first, then a hidden textarea with execCommand for older contexts. */
export async function writeClipboard(text: string): Promise<boolean> {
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
              <motion.span
                key="check"
                className="copy-btn__glyph"
                initial={swap.initial}
                animate={swap.animate}
                exit={swap.exit}
                transition={reduce ? { duration: 0 } : { duration: 0.18 }}
              >
                <Icon name="check" />
              </motion.span>
            ) : (
              <motion.span
                key="copy"
                className="copy-btn__glyph"
                initial={swap.initial}
                animate={swap.animate}
                exit={swap.exit}
                transition={reduce ? { duration: 0 } : { duration: 0.18 }}
              >
                <Icon name="copy" />
              </motion.span>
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
