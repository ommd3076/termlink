import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import './ToggleSwitch.css';

export type SwitchTone = 'forest' | 'slate' | 'amber';

export interface ToggleSwitchProps {
  id: string;
  label: string;
  /** Shorter name used below 640px so the row stays on one line. */
  shortLabel?: string;
  /** Plain-language explanation, read by screen readers through aria-describedby. */
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  onText: string;
  offText: string;
  /** Shorter states used below 640px. */
  onShort?: string;
  offShort?: string;
  onTone: SwitchTone;
  offTone: SwitchTone;
  pending?: boolean;
  disabled?: boolean;
}

const TONE_COLOR: Record<SwitchTone, string> = {
  forest: 'var(--forest)',
  slate: 'var(--slate)',
  amber: 'var(--amber)',
};

const KNOB_SPRING = { type: 'spring' as const, stiffness: 520, damping: 32, mass: 0.6 };
/** Track 36px, knob 16px, 2px inset on each side: 36 - 2 - 16 - 2 = 16px of travel. */
const KNOB_TRAVEL = 16;

/**
 * One compact row: a 36x20 track, then "Name · State" on a single line.
 * The whole row is the hit target and carries role="switch".
 */
export function ToggleSwitch({
  id,
  label,
  shortLabel,
  description,
  checked,
  onChange,
  onText,
  offText,
  onShort,
  offShort,
  onTone,
  offTone,
  pending = false,
  disabled = false,
}: ToggleSwitchProps) {
  const reduce = useReducedMotion();
  const tone = checked ? onTone : offTone;
  const compact = useMediaQuery('(max-width: 639px)');
  const shownLabel = compact && shortLabel ? shortLabel : label;
  const statusText = compact ? (checked ? onShort ?? onText : offShort ?? offText) : checked ? onText : offText;
  const labelId = `${id}-label`;
  const descId = `${id}-desc`;

  const knobTransition = reduce ? { duration: 0 } : KNOB_SPRING;

  return (
    <>
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descId}
        className="toggle"
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span
          className="toggle__track"
          aria-hidden="true"
          style={{ background: checked ? TONE_COLOR[onTone] : 'var(--hairline-color)' }}
        >
          <motion.span
            className="toggle__knob"
            initial={false}
            animate={{ x: checked ? KNOB_TRAVEL : 0 }}
            transition={knobTransition}
            whileTap={reduce ? undefined : { scaleX: 1.15 }}
          />
        </span>

        <span className="toggle__text">
          <span id={labelId} className="toggle__label">
            {shownLabel}
          </span>
          <span className="toggle__sep" aria-hidden="true">
            ·
          </span>
          <span className="toggle__status" style={{ color: TONE_COLOR[tone] }}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={statusText}
                className="toggle__status-text"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={reduce ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
              >
                {statusText}
              </motion.span>
            </AnimatePresence>
            {pending && (
              <motion.span
                className="toggle__pending"
                aria-hidden="true"
                style={{ background: TONE_COLOR[tone] }}
                animate={reduce ? undefined : { opacity: [1, 0.25, 1] }}
                transition={reduce ? undefined : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
          </span>
        </span>
      </button>
      <span id={descId} className="visually-hidden">
        {description}
      </span>
    </>
  );
}
