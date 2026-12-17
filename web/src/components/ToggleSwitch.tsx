import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import './ToggleSwitch.css';

export type SwitchTone = 'forest' | 'slate' | 'amber';

export interface ToggleSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  onText: string;
  offText: string;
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
const KNOB_TRAVEL = 20; // track 44 - 2 * 2px inset - 18px knob

export function ToggleSwitch({
  id,
  label,
  checked,
  onChange,
  onText,
  offText,
  onTone,
  offTone,
  pending = false,
  disabled = false,
}: ToggleSwitchProps) {
  const reduce = useReducedMotion();
  const tone = checked ? onTone : offTone;
  const statusText = checked ? onText : offText;
  const labelId = `${id}-label`;
  const statusId = `${id}-status`;

  const knobTransition = reduce ? { duration: 0 } : KNOB_SPRING;

  return (
    <div className="toggle">
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={statusId}
        className="toggle__hit"
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span
          className="toggle__track"
          style={{ background: checked ? TONE_COLOR[onTone] : 'var(--hairline-color)' }}
        >
          <motion.span
            className="toggle__knob"
            aria-hidden="true"
            initial={false}
            animate={{ x: checked ? KNOB_TRAVEL : 0 }}
            transition={knobTransition}
            whileTap={reduce ? undefined : { scaleX: 1.15 }}
          />
        </span>
      </button>

      <div className="toggle__text">
        <span id={labelId} className="label toggle__label">
          {label}
        </span>
        <span id={statusId} className="toggle__status mono" style={{ color: TONE_COLOR[tone] }}>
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
      </div>
    </div>
  );
}
